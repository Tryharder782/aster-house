# Verification

## Furnished apartment pilot, December 13, 2026

The [courtyard and tour commit](https://github.com/Tryharder782/aster-house/commit/15b2a8833afc11f5b35a924c656d52ad8718078c) passed an independent build and 46 unit tests using an export of its staged files. The following results cover the [complete viewer with The Atelier](https://github.com/Tryharder782/aster-house/commit/034068f9a641e0d750f375c1c162497ecfa80999). The raw report tracks the latest local preview. Earlier entries describe their respective revisions.

- `npm run typecheck` and `npm test` passed. 50 tests across six files. The new tests sample coverage of the 56 m² plan, check door access and facade alignment for the twelve placements, check reachable viewpoints and blocked movement, and round-trip supported links across the catalog.
- `npm run build` passed. Vite still flags the large 3D chunk at 1,178.99 kB minified and 329.36 kB gzip. The separate Atelier module is 23.96 kB minified and 10.54 kB gzip.
- `npm run test:e2e` passed 25/25 Chrome scenarios on port 5273 in 2.7 minutes. The new cases open floor 4, select F04-U03, verify that the detailed model waits for explicit entry, enter Living, move, switch light, view every stop in fullscreen, return to the apartment, navigate history and check a different type. The 360 × 800 touch emulation checks an odd-floor direct link, tap controls, layout width, filter exclusion and the 2D plan. Existing cases cover building and unit mesh clicks, DOM selection, storage, reduced motion, responsive views and WebGL fallback and recovery.
- `npm run test:performance` passed in 17.8 seconds on the production preview on port 5283. The [report](artifacts/performance.json) records 4,900,941 encoded bytes for the initial load compared with 4,896,813 for the tour stage. None of the 27 recorded resources was the Atelier chunk. No console errors or failed requests were reported. In one unthrottled first navigation on Windows, Chrome 159, i7-11700F and RTX 3080, Standard at 1440 × 1000 and DPR 1, the first 3D hotspot was visible at 5.373 s and the day reflection at 5.428 s. Golden switched at 85 ms with its reflection at 90 ms. Evening switched at 105 ms with its reflection at 111 ms. An earlier run of the same build observed 4.344 s to the hotspot and 4.383 s to the day reflection. The variation is a reason to collect multiple runs before drawing conclusions about speed. Animation frame scheduling in the report does not measure GPU rendering speed.

### Visual checks and interaction

Reviewed the overview and all five first-person positions in Chrome. Compared indoor lighting, north and south window views and the south-facing view from floors 2, 4 and 12. Checked return to the building after entering from the landing page. The same time preset remained selected. The comparison page at `artifacts/screenshots-compare/atelier.html` loaded all 17 pairs both locally by file and over HTTP. Keyboard input moved its divider from 50 to 51. At 360 px the document width stayed at 360 px. The local offline ZIP contains one HTML page and 20 JPEGs. The comparison files are outside the production bundle.

An additional local Chrome check at 1366 × 768 used the development server on port 5273. Starting from the building, opening the furnished overview took 1,964 ms before and 1,927 ms after preparing the apartment shaders separately. From the overview, the first Living click to the room's two-frame ready marker took 7,230 ms before and 1,848 ms after. These are individual observations in separate browser runs. The marker does not wait for every outdoor asset. The results are not a production latency guarantee.

The window view uses the rendered courtyard and a simplified lower portion of the tower. The balcony is outside the walking area. Lighting, the mirror and collision boundaries are approximations. The sun direction is tuned for the rooms. No physical phone, Safari, Firefox, sustained frame-rate, heat or GPU memory testing was performed for this stage.

## Tour, first-person walk and golden hour, December 13, 2026

- `npm run typecheck` passed. `npm test` passed all 46 tests, including clear starting points, path continuity, obstacles and sliding along path edges.
- `npm run build` passed. Vite warned about the lazy 3D chunk at 1,174.49 kB minified and 327.80 kB gzip. The warning remains enabled.
- `npm run bake:reflections` regenerated the Day, Golden and Evening probes. `npm run bake:views` regenerated the loading image and three amenity previews. Visual review caught interactive buttons in an earlier poster. The preview script and architecture screenshot tests now hide controls while capturing the WebGL canvas. The revised loading image was inspected.
- `npm run test:e2e` passed 23/23 Chrome scenarios on port 5273 in 2.5 minutes. This includes the new tour, interruption and skip actions, a floor change during the approach, walking, fullscreen, tab expansion with the native API disabled, reduced motion, touch controls and the Golden reflection request. The suite also covers the tower and apartment mesh raycasters, the DOM workflow, all 48 cards, browser history, filters, local storage, responsive views, the 2D option and WebGL loss and recovery.
- `npm run test:performance` passed on port 5283. No failed requests or console errors in this run. Local rendering during capture also produced Three.js Clock deprecation and driver precision warnings.

### Comparison and visual review

Checked the flight across a fullscreen change and its return to the tower, repeat selection of Garden after a drag, door and playground framing, all five walking stops, the floor approach and the isolated floor at 1366 × 768. The local review page at `artifacts/screenshots-compare/light.html` compares all three light states from the same 11 viewpoints. Chrome loaded all 33 pairs at 1600 × 1000, moved the divider from 50 to 22 and reported a 360 px document width at a 360 px viewport in both modes. Repeated with a local file URL. The earlier page still passed 45 pairs at 1600 × 1000 and a 390 px width check. The new offline archive contains two pages and 78 JPEGs outside the production bundle.

### Cold start and interaction

Windows, Chrome 159.0.8154.58, i7-11700F, RTX 3080, Standard, 1440 × 1000, DPR 1. One fresh local browser context per stage with no throttling. The first visible hotspot and reflection markers describe application readiness. The flight may still be moving at this point. The initial resource sample excludes the Golden and Evening reflection maps, which the test requests separately.

| Observation | Ground-level pass | Tour and walk |
| --- | ---: | ---: |
| Initial encoded bytes | 4,892,717 | 4,896,813 |
| First visible 3D hotspot | 5.452 s | 4.234 s |
| Day reflection marker | 5.466 s | 4.271 s |
| Evening switch / reflection marker | 163 / 169 ms | 123 / 128 ms |
| Golden switch / reflection marker | — | 64 / 69 ms |

The initial sample remained below the 5,000,000 byte limit. These single observations can vary across runs. Browser frame scheduling cannot establish GPU frame rate. The scene uses precomputed reflections and static residents. Walking uses simplified collisions limited to the paved routes. Mobile checks used viewport and touch emulation. Physical phones, Safari, Firefox, sustained GPU load and thermal behavior remain unverified. No new release was made.

## Ground-level landscape and vehicles, December 12, 2026

The second local stage adds two car bodies, eight parked cars, roadside drainage, directional wood grain, staggered promenade slabs, branching foliage, five new flower beds, four entrance lights and additional seating contact shadows. Both reflection maps, the loading image and the three amenity previews were regenerated from the local model.

- `npm run typecheck` passed. `npm test` passed all 42 tests, including four cases covering tyre contact, finite vehicle buffers, parking clearance and the Light tree skeleton.
- `npm run build` passed. Vite still reports a chunk-size warning for the 3D module (1,167.83 kB minified, 324.95 kB gzip).
- `npm run test:e2e` passed 20/20 scenarios in Chrome in 1.9 minutes on port 5273. Coverage included 3D ray picking and DOM selection, 48 cards, URL history, filters, storage, keyboard navigation, emulated touch widths, lighting and quality modes, 2D fallback and WebGL context recovery.
- `npm run test:performance` passed against the local build on port 5283.

### Comparison and capture coverage

Inspected the entry, garden, play area, vehicle close-up, main facade and evening gate in Chrome. Also checked Light captures of the parking, entry, garden and building. In the local comparison page, Chrome loaded all 45 pair selections at 1600 × 1000 and the range control moved from 50 to 22. At 390 CSS pixels the document had no horizontal overflow. The separate parking camera exists in the capture tool only. Exterior comparisons use the same camera coordinates and hide the UI. The first-screen option preserves each version's original composition.

The comparison page is a local QA artifact at `artifacts/screenshots-compare/index.html`. It uses the original f0ad41a model, the previous lighting stage and the current pass. The adjacent offline archive includes the HTML and 45 JPEGs. Neither the comparison page nor the archive is included in the Vite production bundle.

### One local desktop measurement per stage

Windows, Chrome 159.0.8154.58, i7-11700F, RTX 3080, 1440 × 1000, DPR 1, Standard, isolated browser context and no throttling.

| Observation | Lighting pass | Ground-level pass |
| --- | ---: | ---: |
| Initial encoded bytes | 4,879,641 | 4,892,717 |
| First visible 3D hotspot | 4.773 s | 5.452 s |
| Day reflection marker | 4.788 s | 5.466 s |
| Evening switch | 145 ms | 163 ms |
| Evening reflection marker | 151 ms | 169 ms |

Startup in this run was 679 ms slower. The initial payload grew by 13,076 bytes and remains below the 5 MB budget. Both 3.5-second samples had 4.3 ms p95 frame callback intervals and zero intervals over 50 ms. This describes browser scheduling. The performance run recorded no page errors, console errors or failed requests. Development captures logged Three.js Clock deprecation and ANGLE arithmetic precision warnings.

Physical mobile devices, other browsers, GPU frame rate, GPU memory and thermal behavior remain untested. Camera-dependent reflections use fixed panoramas. Cars, plants and residents remain static. No public deployment was made.

## Exterior lighting and presentation, December 12, 2026

This local pass follows the portfolio audit below. The public site was not updated. The raw report has since been updated for the ground-level pass above.

| Check | Result |
| --- | --- |
| `npm run bake:reflections` and `npm run bake:views` | Generated two courtyard maps, a loading image and three amenity images from the scene |
| `npm run typecheck` and `npm test` | Passed, 38 unit tests |
| `npm run build` | Passed with the Vite chunk-size warning for the lazy 3D bundle (1,155,915 bytes minified) |
| `npm run test:e2e` | Passed all 20 scenarios in Chrome in 1.8 minutes on the final run |
| `npm run test:performance` | Passed against the local production build on port 5283 |

Windows reserved ports 5101–5200 on this machine. The development server and browser suite used port 5273 via `PROPERTY_EXPLORER_DEV_PORT`. The 10-second expectation timeout is unchanged.

Browser checks covered selecting a floor on the actual tower and then a unit marker, DOM selection, all 48 units, URL and history, filters, saved units, invalid storage, keyboard input, emulated touch layouts, day/evening, quality controls, 2D mode and recovery from WebGL context loss. An earlier rendering defect left the window interiors visible through missing cladding even though picking succeeded. The renderer now prepares the shadows before asynchronous material compilation. The exterior test also checks that warm stone occupies over 8% of a central facade sample in the rendered day view after the poster disappears.

Additional local production checks at 1366 × 768 and an emulated 390 × 844 held the HDR request to inspect the loading image. Captures after Day → Evening → Day matched the initial day JPEG hashes at both sizes. All three opening hotspot centers passed hit testing. A horizontal drag across Building A preserved the URL at both sizes. When the garden moved out of frame on the narrow viewport, its marker hid as intended. The day, evening and four supporting gallery images come from the final Chrome run.

### Local desktop measurement

One fresh Chrome 159.0.8154.58 context per measurement on Windows, i7-11700F, RTX 3080, 1440 × 1000, DPR 1, Standard, no throttling. The comparison uses the December 12 local audit as the baseline.

| Observation | Before | After |
| --- | ---: | ---: |
| Encoded initial resources | 4,704,681 bytes | 4,879,641 bytes |
| First visible 3D hotspot | 7.37 s | 4.773 s |
| Day reflection marker | 12.27 s | 4.788 s |
| First evening switch | 5.97 s | 0.145 s |

The evening reflection marker appeared after 151 ms. The new initial payload includes the 94,376-byte poster and 74,098-byte day reflection map. No failed requests, page errors or console errors were recorded. Frame callbacks in two roughly 3.5-second samples had a 4.3 ms p95 interval with no intervals above 50 ms. These figures describe browser scheduling only. JavaScript heap use was about 183 MB. GPU memory, sustained thermal load, real phones, Safari and Firefox were not measured. The measurements apply to this local build and machine.

The reflections use two fixed scene captures with view-dependent sampling. The room depth is a shader effect. Distant buildings, cars, figures and trees still use simplified or static geometry. The audit's separate filter, selected-unit visibility and failed model retry cases remain open.

## Browser and application coverage, November 30, 2026

The November 30, 2026 landscaped-lawn pass completed TypeScript checking, **38 unit tests**, a production build and **20 Chrome end-to-end scenarios**. The scenarios cover 3D picking, all 48 catalog entries, filter behavior, deep links and history, favorites and corrupted storage, keyboard navigation, emulated mobile layout, graphics modes, and WebGL context loss and recovery.

Inspected the updated Complex and Arrival captures in Chrome. The site tests sample the planted island boundaries for path clearance, verify that beds are excluded from the lawn, and confirm the new seating pocket is connected to the promenade. The earlier garden update also checked separation of the pool terrace and playground. The local README overview uses the new scene capture.

## Production measurement, November 30, 2026

Single desktop run with Windows, RTX 3080, headless Chrome 158.0.8127.37, Standard quality, 1440 × 1000 viewport, DPR 1, fresh browser context and no throttling. Served by local Vite preview on November 30, 2026.

| Metric | Result |
| --- | --- |
| Initial encoded resources | 4,704,681 bytes |
| First 3D control observed | 7.48 s |
| First courtyard reflection observed | 12.37 s |
| First Evening switch observed | 5.95 s |
| Page or console errors and failed requests | 0 |

The production performance test passed. The first 3D control took about 1.3 s longer to observe in this run than in the preceding garden pass. The linked raw report now covers the latest pass. Browser frame scheduling is measured separately from GPU frame rate. Mobile coverage uses Chrome emulation. Physical mobile devices, Safari, Firefox and sustained GPU load are untested.

## Portfolio audit, December 12, 2026

At audit time, the Vercel production alias and the local checkout both pointed to f0ad41a. No runtime changes were made. Type checking, 38 unit tests, the production build, 20 Chrome scenarios and one production measurement passed. Vite flagged the 1.14 MB minified scene chunk. The local test servers were stopped after test execution to let the browser reporters finish.

On Windows with Chrome 159.0.8154.58, RTX 3080, i7-11700F, 1440 × 1000, DPR 1, Standard and no artificial slowdown, local preview measured 4,704,681 encoded resource bytes. The first visible 3D hotspot appeared at 7.37 s, the courtyard reflection marker at 12.27 s, and the first Evening switch measurement took 5.97 s. The November figures are retained above.

Three fresh Chrome launches against the public Vercel URL observed the first hotspot at 8.203, 7.201 and 6.902 s. Corresponding reflection markers appeared at 12.336, 11.286 and 10.975 s. Two reloads took 2.597 and 2.574 s to the first hotspot. These are lab observations of specific UI markers. No field data or GPU frame-rate claim is implied.

Additional local checks reproduced a drag selecting F08, a nine-match filter landing on a floor with no selectable units, a selected marker below the fold at 1366 × 768, a mobile hotspot covered by Garden, and a simulated tree-model failure that put the scene into 2D. After Retry 3D, no second request was seen within 3.9 s. These were open at audit time. See the latest checks above for the drag and mobile marker changes. Mobile tests used viewport and touch emulation. Physical phones, screen readers, Safari, Firefox, GPU memory and sustained thermal behavior remain unverified.
