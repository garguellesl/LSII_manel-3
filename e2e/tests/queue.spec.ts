import { expect, test, request as playwrightRequest } from '@playwright/test';
import { createOwnVideo, registerUser } from '../fixtures/api';
import { uniqueUser } from '../fixtures/users';

/**
 * RF-13/T13.24 (specs/sprint-4/watch.md): the queue auto-advances to the next
 * video. "Ended" is dispatched directly on the real <video> element rather than
 * waiting for the sample file to actually finish decoding, exercising the real
 * onEnded handler/navigation without depending on real playback duration.
 */

async function setup(baseURL: string, browser: import('@playwright/test').Browser) {
  const api = await playwrightRequest.newContext({ baseURL });
  await registerUser(api, uniqueUser('queue'));
  const next = await createOwnVideo(api, { title: `Queue next ${crypto.randomUUID()}`, description: '' });
  const current = await createOwnVideo(api, { title: `Queue current ${crypto.randomUUID()}`, description: '' });
  const context = await browser.newContext({ baseURL, storageState: await api.storageState() });
  return { api, next, current, context };
}

test('the queue auto-advances to the next video when the current one ends', async ({ browser, baseURL }) => {
  const fixture = await setup(baseURL!, browser);
  try {
    const page = await fixture.context.newPage();

    // Queue the "next" video while it is the one open, then move to "current" to play it.
    await page.goto(`/videos/${fixture.next.id}`);
    await page.getByRole('button', { name: 'Añadir a la cola' }).click();
    const panel = page.getByRole('region', { name: 'Cola de reproducción' });
    await expect(panel.getByText(fixture.next.title)).toBeVisible();

    await page.goto(`/videos/${fixture.current.id}`);
    await expect(page.getByRole('heading', { level: 1, name: fixture.current.title })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Cola de reproducción' }).getByText(fixture.next.title)).toBeVisible();

    await page.locator('video').evaluate((element) => element.dispatchEvent(new Event('ended')));

    await expect(page.getByRole('heading', { level: 1, name: fixture.next.title })).toBeVisible();
    await expect(page.getByText('La cola está vacía.')).toBeVisible();
  } finally {
    await fixture.context.close();
    await fixture.api.dispose();
  }
});

test('removing a video from the queue panel keeps the remaining order', async ({ browser, baseURL }) => {
  const fixture = await setup(baseURL!, browser);
  try {
    const page = await fixture.context.newPage();
    await page.goto(`/videos/${fixture.current.id}`);
    await page.getByRole('button', { name: 'Añadir a la cola' }).click();

    await page.goto(`/videos/${fixture.next.id}`);
    await page.getByRole('button', { name: 'Añadir a la cola' }).click();

    const panel = page.getByRole('region', { name: 'Cola de reproducción' });
    await expect(panel.getByRole('listitem')).toHaveCount(2);
    await page
      .getByRole('button', { name: `Quitar «${fixture.current.title}» de la cola` })
      .click();
    await expect(panel.getByRole('listitem')).toHaveCount(1);
    await expect(panel.getByText(fixture.next.title)).toBeVisible();
  } finally {
    await fixture.context.close();
    await fixture.api.dispose();
  }
});
