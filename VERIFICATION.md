# Verification

## Browser and application coverage

The November 22, 2026 local pass completed TypeScript checking, **36 unit tests**, a production build, **20 Chrome end-to-end scenarios** and a production performance measurement. The scenarios cover 3D picking, all 48 catalog entries, filter behavior, deep links and history, favorites and corrupted storage, keyboard navigation, emulated mobile layout, graphics modes, and WebGL context loss and recovery.

The courtyard captures were inspected after correcting the building–podium seam, stair supports and lawn coverage. The published gallery uses captures of the application. See [the README](README.md) for the gallery and [the Actions history](https://github.com/Tryharder782/aster-house/actions/workflows/ci.yml) for public CI results.

## Production measurement

Single desktop run with Windows, RTX 3080, headless Chrome 158.0.8127.36, Standard quality, 1440 × 1000 viewport, DPR 1, fresh browser context and no throttling. Served by local Vite preview on November 22, 2026.

| Metric | Result |
| --- | --- |
| Initial encoded resources | 4,700,806 bytes |
| First 3D control observed | 6.16 s |
| First courtyard reflection observed | 9.93 s |
| First Evening switch observed | 5.10 s |
| Page or console errors and failed requests | 0 |

See the [raw performance report](artifacts/performance.json). Browser frame scheduling is measured separately from GPU frame rate. Mobile coverage uses Chrome emulation. Physical mobile devices, Safari, Firefox and sustained GPU load are untested.
