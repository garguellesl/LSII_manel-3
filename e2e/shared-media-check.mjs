import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const [base, videoUrl, imageUrl] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });

try {
  const page = await browser.newPage();
  await page.route(base + '/__shared-media-test', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Shared media</title>' })
  );
  await page.goto(base + '/__shared-media-test');
  const media = await page.evaluate(async ({ videoUrl, imageUrl }) => {
    const image = new Image();
    image.src = imageUrl;
    await image.decode();
    const video = document.createElement('video');
    video.muted = true;
    video.src = videoUrl;
    document.body.append(image, video);
    await video.play();
    const target = video.duration * 0.6;
    const seek = new Promise((resolve) => video.addEventListener('seeked', resolve, { once: true }));
    video.currentTime = target;
    await seek;
    const position = video.currentTime;
    video.pause();
    return { position, target, width: video.videoWidth, thumbWidth: image.naturalWidth };
  }, { videoUrl, imageUrl });
  assert(media.width > 0 && media.thumbWidth > 0);
  assert(media.position >= media.target && media.position < media.target + 1);
  console.log('Chromium displayed the thumbnail, decoded the video and sought to another position.');
} finally {
  await browser.close();
}
