import { expect, test, request as playwrightRequest } from '@playwright/test';
import { createOwnVideo, registerUser } from '../fixtures/api';
import { uniqueUser } from '../fixtures/users';

/**
 * RF-13/T13.07 (specs/sprint-4/watch.md): a watched video appears in the owner's
 * history and can be removed, with the removal surviving a reload. The actual
 * encoded MP4 never has to finish decoding in the browser: dispatching the same
 * "playing" DOM event the real player listens for triggers the real recording
 * network call against the real backend, which is what this test verifies.
 */

async function setup(baseURL: string, browser: import('@playwright/test').Browser) {
  const api = await playwrightRequest.newContext({ baseURL });
  const owner = await registerUser(api, uniqueUser('watch-history'));
  const video = await createOwnVideo(api, {
    title: `Watch history ${crypto.randomUUID()}`,
    description: 'History entry',
  });
  const context = await browser.newContext({ baseURL, storageState: await api.storageState() });
  return { api, owner, video, context };
}

test('a history entry appears after a real playback and can be removed, surviving a reload', async ({
  browser,
  baseURL,
}) => {
  const fixture = await setup(baseURL!, browser);
  try {
    const page = await fixture.context.newPage();
    await page.goto(`/videos/${fixture.video.id}`);
    await expect(page.getByRole('heading', { level: 1, name: fixture.video.title })).toBeVisible();

    // The real onPlaying handler fires videoClient.recordPlay against the real backend,
    // asynchronously; wait for that network call to actually complete before navigating away.
    const [response] = await Promise.all([
      page.waitForResponse((res) => res.url().includes('/plays') && res.request().method() === 'POST'),
      page.locator('video').evaluate((element) => element.dispatchEvent(new Event('playing'))),
    ]);
    expect(response.status()).toBe(204);

    await page.goto('/history');
    const entry = page.getByRole('heading', { name: fixture.video.title });
    await expect(entry).toBeVisible();

    const removeButton = page.getByRole('button', { name: 'Eliminar del historial' });
    await removeButton.click();
    await page.getByRole('dialog').getByRole('button', { name: 'Eliminar', exact: true }).click();
    await expect(entry).toHaveCount(0);
    await expect(page.getByText('Todavía no has visto ningún vídeo.')).toBeVisible();

    await page.reload();
    await expect(page.getByText('Todavía no has visto ningún vídeo.')).toBeVisible();
    await expect(page.getByRole('heading', { name: fixture.video.title })).toHaveCount(0);
  } finally {
    await fixture.context.close();
    await fixture.api.dispose();
  }
});
