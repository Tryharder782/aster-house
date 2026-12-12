// npm run bake:reflections. Vite serves the capture hook only for this local
// authoring session. The production viewer never needs a second scene render.
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { readFileSync, writeFileSync } from 'node:fs';

const server = await createServer({
  optimizeDeps: { include: ['three/examples/jsm/postprocessing/Pass.js'] },
  server: {
    watch: { ignored: ['**/public/assets/views/**'] },
    host: '127.0.0.1',
    port: 5289,
    strictPort: true,
  },
  plugins: [
    {
      name: 'courtyard-probe',
      enforce: 'pre',
      load(id) {
        if (id.endsWith('/scene/CourtyardReflection.tsx'))
          return readFileSync(new URL('./capture-probe.js', import.meta.url), 'utf8');
      },
    },
  ],
});
await server.listen();
let browser;
const output = new Map();
try {
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: 'reduce',
  });
  page.on('pageerror', console.error);
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text());
  });
  await page.goto('http://127.0.0.1:5289/');
  for (const time of ['day', 'golden', 'evening']) {
    if (time !== 'day')
      await page.getByRole('button', { name: 'View ' + time, exact: true }).click();
    const url = await page.waitForFunction((key) => window[key], 'probe_' + time, {
      timeout: 60000,
    });
    const bytes = Buffer.from((await url.jsonValue()).split(',')[1], 'base64');
    output.set(time, bytes);
    console.log(time, bytes.length);
  }
} finally {
  await browser?.close();
  await server.close();
}
for (const [time, bytes] of output)
  writeFileSync('public/assets/views/probe-' + time + '.webp', bytes);
