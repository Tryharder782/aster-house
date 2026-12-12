import { test, expect } from '@playwright/test';
import { mkdirSync, writeFileSync, readdirSync, statSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { cpus, totalmem, platform } from 'node:os';

test('production cold load and camera interaction measurement', async ({ page, browser }) => {
  const errors: string[] = [],
    failures: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('requestfailed', (r) => failures.push(r.url()));
  const start = Date.now();
  await page.goto('/');
  await expect(
    page.getByRole('button', { name: 'Explore The Sky Terrace', exact: true }),
  ).toBeVisible();
  const ready = Date.now() - start;
  const canvas = page.locator('canvas');
  const initial = await page.evaluate(() => {
    const n = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    const c = document.querySelector('canvas')!,
      gl = c.getContext('webgl2')!,
      ext = gl.getExtension('WEBGL_debug_renderer_info');
    const memory = (
      performance as Performance & { memory?: { usedJSHeapSize: number; totalJSHeapSize: number } }
    ).memory;
    return {
      userAgent: navigator.userAgent,
      dpr: devicePixelRatio,
      renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unavailable',
      vendor: ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : 'unavailable',
      domContentLoadedMs: n.domContentLoadedEventEnd,
      loadEventMs: n.loadEventEnd,
      resourceTransferBytes: resources.reduce((v, r) => v + r.transferSize, 0),
      resourceEncodedBytes: resources.reduce((v, r) => v + r.encodedBodySize, 0),
      resourceDecodedBytes: resources.reduce((v, r) => v + r.decodedBodySize, 0),
      resources: resources.map((r) => ({
        name: new URL(r.name).pathname,
        transfer: r.transferSize,
        encoded: r.encodedBodySize,
        decoded: r.decodedBodySize,
      })),
      jsHeapUsedBytes: memory?.usedJSHeapSize ?? null,
      jsHeapAllocatedBytes: memory?.totalJSHeapSize ?? null,
    };
  });
  const orbit = async () => {
    const box = (await page.locator('canvas').boundingBox())!;
    // rAF intervals measure browser scheduling during an actual pointer orbit, not GPU FPS.
    const samples = page.evaluate(
      () =>
        new Promise<{
          medianMs: number;
          p95Ms: number;
          longFramesOver50Ms: number;
          sampleCount: number;
          periodMs: number;
        }>((resolve) => {
          const a: number[] = [];
          let previous = performance.now(),
            first = previous;
          const step = (now: number) => {
            a.push(now - previous);
            previous = now;
            if (now - first < 3500) requestAnimationFrame(step);
            else {
              a.shift();
              const sorted = [...a].sort((x, y) => x - y);
              resolve({
                medianMs: sorted[Math.floor(sorted.length * 0.5)],
                p95Ms: sorted[Math.floor(sorted.length * 0.95)],
                longFramesOver50Ms: a.filter((x) => x > 50).length,
                sampleCount: a.length,
                periodMs: now - first,
              });
            }
          };
          requestAnimationFrame(step);
        }),
    );
    await page.mouse.move(box.x + box.width * 0.45, box.y + box.height * 0.5);
    await page.mouse.down();
    for (let i = 0; i < 100; i++) {
      await page.mouse.move(
        box.x + box.width * (0.45 + 0.14 * Math.sin(i / 24)),
        box.y + box.height * (0.5 + 0.025 * Math.cos(i / 20)),
      );
      await page.waitForTimeout(30);
    }
    await page.mouse.up();
    return await samples;
  };
  await expect(canvas).toHaveAttribute('data-reflection', 'courtyard');
  const dayReflectionObservedMs = Date.now() - start;
  const interaction = await orbit();
  const measureSwitch = async (mode: 'evening' | 'golden') => {
    const button = page.getByRole('button', { name: 'View ' + mode, exact: true });
    const probe = page.waitForResponse((r) => r.url().endsWith('/probe-' + mode + '.webp'));
    const started = Date.now();
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
    const switchMs = Date.now() - started;
    expect((await probe).ok()).toBe(true);
    await expect(canvas).toHaveAttribute('data-reflection', 'courtyard');
    return { switchMs, reflectionMs: Date.now() - started };
  };
  const evening = await measureSwitch('evening');
  const eveningInteraction = await orbit();
  const golden = await measureSwitch('golden');
  expect(initial.resources.some((r) => /probe-(evening|golden)/.test(r.name))).toBe(false);
  expect(initial.resourceEncodedBytes).toBeLessThanOrEqual(5_000_000);
  let decodedBuildBytes = 0,
    gzipBuildBytes = 0;
  const assetFiles = (folder: string): string[] =>
    readdirSync(folder).flatMap((name) => {
      const path = `${folder}/${name}`;
      return statSync(path).isDirectory() ? assetFiles(path) : [path];
    });
  for (const path of assetFiles('dist/assets')) {
    const bytes = readFileSync(path);
    decodedBuildBytes += bytes.length;
    gzipBuildBytes += gzipSync(bytes).length;
  }
  expect(errors).toEqual([]);
  expect(failures).toEqual([]);
  mkdirSync('artifacts', { recursive: true });
  writeFileSync(
    'artifacts/performance.json',
    JSON.stringify(
      {
        measuredAtUtc: new Date().toISOString(),
        browserVersion: browser.version(),
        os: platform(),
        cpu: cpus()[0]?.model,
        systemMemoryBytes: totalmem(),
        viewport: { width: 1440, height: 1000 },
        quality:
          'Standard, DPR cap 1.6, shadows 3072, HDRI, baked courtyard probes, instanced foliage',
        cache: 'new isolated browser context, first navigation, no service worker',
        throttling: 'none',
        productionServer: `Vite preview, ${new URL(page.url()).origin}, encoded and decoded HTTP sizes from browser timing`,
        readyHotspotObservedMs: ready,
        dayReflectionObservedMs,
        ...initial,
        interaction,
        eveningSwitchObservedMs: evening.switchMs,
        eveningReflectionObservedMs: evening.reflectionMs,
        eveningInteraction,
        goldenSwitchObservedMs: golden.switchMs,
        goldenReflectionObservedMs: golden.reflectionMs,
        decodedBuildBytes,
        gzipBuildBytes,
        errors,
        requestFailures: failures,
        limits: [
          'rAF scheduling is not GPU render FPS',
          'Heap is advisory Chromium performance.memory, not decoded GPU memory',
          'One desktop run; no physical mobile or thermal soak test',
        ],
      },
      null,
      2,
    ),
  );
});
