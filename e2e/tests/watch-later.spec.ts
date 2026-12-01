import { expect, test, request as playwrightRequest } from '@playwright/test';
import { createOwnVideo, registerUser } from '../fixtures/api';
import { uniqueUser } from '../fixtures/users';

/**
 * RF-13/T13.16 (specs/sprint-4/watch.md): add to Watch Later -> reload -> still
 * there -> remove. The button's accessible name stays "Ver más tarde" regardless
 * of saved state (aria-pressed carries the state), so a single, stable locator
 * is used throughout.
 */

async function setup(baseURL: string, browser: import('@playwright/test').Browser) {
  const api = await playwrightRequest.newContext({ baseURL });
  const owner = await registerUser(api, uniqueUser('watch-later'));
  const video = await createOwnVideo(api, {
    title: `Watch later ${crypto.randomUUID()}`,
    description: 'Saved for later',
  });
  const context = await browser.newContext({ baseURL, storageState: await api.storageState() });
  return { api, owner, video, context };
}

test('add to Watch Later survives a reload and remove drops it from both the player and the list', async ({
  browser,
  baseURL,
}) => {
  const fixture = await setup(baseURL!, browser);
  try {
    const page = await fixture.context.newPage();
    await page.goto(`/videos/${fixture.video.id}`);
    const button = page.getByRole('button', { name: 'Ver más tarde' });
    await expect(button).toBeEnabled();
    await expect(button).toHaveAttribute('aria-pressed', 'false');

    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');

    await page.reload();
    const reloadedButton = page.getByRole('button', { name: 'Ver más tarde' });
    await expect(reloadedButton).toHaveAttribute('aria-pressed', 'true');

    await page.goto('/watch-later');
    await expect(page.getByRole('heading', { name: 'Ver más tarde' })).toBeVisible();
    const savedLink = page.getByRole('link', { name: fixture.video.title });
    await expect(savedLink).toBeVisible();

    await page.getByRole('button', { name: `Quitar "${fixture.video.title}" de ver más tarde` }).click();
    await expect(savedLink).toHaveCount(0);
    await expect(page.getByText('Todavía no has guardado ningún vídeo para ver más tarde.')).toBeVisible();

    await page.goto(`/videos/${fixture.video.id}`);
    await expect(page.getByRole('button', { name: 'Ver más tarde' })).toHaveAttribute('aria-pressed', 'false');
  } finally {
    await fixture.context.close();
    await fixture.api.dispose();
  }
});

test('an anonymous visitor sees no Watch Later control', async ({ browser, baseURL }) => {
  const api = await playwrightRequest.newContext({ baseURL });
  await registerUser(api, uniqueUser('watch-later-owner'));
  const video = await createOwnVideo(api, { title: `Public ${crypto.randomUUID()}`, description: '' });
  const guest = await browser.newContext({ baseURL });
  try {
    const page = await guest.newPage();
    await page.goto(`/videos/${video.id}`);
    await expect(page.getByRole('heading', { level: 1, name: video.title })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ver más tarde' })).toHaveCount(0);
  } finally {
    await guest.close();
    await api.dispose();
  }
});
