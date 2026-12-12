// Render the initial poster and the three amenity previews with the viewer's
// own cameras. Capture only the WebGL canvas, excluding all navigation.
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { writeFileSync } from 'node:fs';

const s = await createServer({ server: { host: '127.0.0.1', port: 5292, strictPort: true } });
await s.listen();
const files = new Map();
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: 'reduce',
  });
  page.on('pageerror', console.error);
  await page.goto('http://127.0.0.1:5292/');
  const canvas = page.locator('canvas[data-reflection=courtyard]');
  await canvas.waitFor({ timeout: 45000 });
  await page.locator('.scene-poster').waitFor({ state: 'detached' });
  for (const [id, label] of [
    ['arrival', null],
    ['courtyard', 'View garden'],
    ['fitness', 'View entry'],
    ['terrace', 'Explore The Sky Terrace'],
  ]) {
    if (id === 'terrace')
      await page.getByRole('button', { name: 'View building', exact: true }).click();
    if (label) await page.getByRole('button', { name: label, exact: true }).click();
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
    );
    // Read the composited canvas through a local screenshot. WebGL does not
    // preserve the framebuffer between renders in the production viewer.
    const capture = await canvas.screenshot({
      style:
        'body *, .scene-canvas-host::after {visibility:hidden!important} canvas {visibility:visible!important}',
    });
    const data = await page.evaluate(
      async ({ src, initial }) => {
        const image = new Image();
        image.src = src;
        await image.decode();
        const c = document.createElement('canvas');
        c.width = initial ? 960 : 720;
        c.height = initial ? 780 : 360;
        const scale = Math.max(c.width / image.width, c.height / image.height);
        c.getContext('2d').drawImage(
          image,
          (c.width - image.width * scale) / 2,
          (c.height - image.height * scale) / 2,
          image.width * scale,
          image.height * scale,
        );
        return c.toDataURL('image/webp', initial ? 0.8 : 0.89);
      },
      { src: 'data:image/png;base64,' + capture.toString('base64'), initial: id === 'arrival' },
    );
    const bytes = Buffer.from(data.split(',')[1], 'base64');
    console.log(id, bytes.length);
    files.set(id, bytes);
  }
} finally {
  await browser?.close();
  await s.close();
}
for (const [id, bytes] of files) writeFileSync('public/assets/views/' + id + '.webp', bytes);
