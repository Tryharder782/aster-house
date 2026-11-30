# Verification

## Browser and application coverage

The November 30, 2026 landscaped-lawn pass completed TypeScript checking, **38 unit tests**, a production build and **20 Chrome end-to-end scenarios**. The scenarios cover 3D picking, all 48 catalog entries, filter behavior, deep links and history, favorites and corrupted storage, keyboard navigation, emulated mobile layout, graphics modes, and WebGL context loss and recovery.

Inspected the updated Complex and Arrival captures in Chrome. The site tests sample the planted island boundaries for path clearance, verify that beds are excluded from the lawn, and confirm the new seating pocket is connected to the promenade. The earlier garden update also checked separation of the pool terrace and playground. The local README overview uses the new scene capture.

## Production measurement

Single desktop run with Windows, RTX 3080, headless Chrome 158.0.8127.37, Standard quality, 1440 × 1000 viewport, DPR 1, fresh browser context and no throttling. Served by local Vite preview on November 30, 2026.

| Metric | Result |
| --- | --- |
| Initial encoded resources | 4,704,681 bytes |
| First 3D control observed | 7.48 s |
| First courtyard reflection observed | 12.37 s |
| First Evening switch observed | 5.95 s |
| Page or console errors and failed requests | 0 |

The production performance test passed. The first 3D control took about 1.3 s longer to observe in this run than in the preceding garden pass. See the [raw performance report](artifacts/performance.json). Browser frame scheduling is measured separately from GPU frame rate. Mobile coverage uses Chrome emulation. Physical mobile devices, Safari, Firefox and sustained GPU load are untested.
