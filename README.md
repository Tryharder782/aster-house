# Aster House

[![CI](https://github.com/Tryharder782/aster-house/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Tryharder782/aster-house/actions/workflows/ci.yml)

**[Explore the complex](https://aster-house-lilac.vercel.app/)** · **[Step inside F04-U03](https://aster-house-lilac.vercel.app/?floor=F04&unit=F04-U03&interior=1)** · [Browse in 2D](https://aster-house-lilac.vercel.app/?view=2d) · [Roadmap](TODO.md)

Aster House is an interactive property explorer built with React, TypeScript, Three.js and React Three Fiber. Walk through the courtyard, pick a floor on the facade, then step inside a furnished apartment to see the view from its windows.

[![Building A in daylight with the floor selector and the apartment catalog](docs/images/building-day.webp)](https://aster-house-lilac.vercel.app/)

This personal portfolio project uses fictional architecture, availability and USD prices. Building A contains the entire catalog. Buildings B and C frame the courtyard. There is no booking service or backend.

## Try the walkthrough

1. Choose **Walk** and visit **Garden** or **Playground**. Switch between **Day**, **Golden** and **Evening** from the same spot. Choose **Exit walk** to return to Building A.
2. Select **04** on the tower or floor list. Pick **F04-U03** and choose **Explore interior**. The **Tour a furnished home** shortcut takes you straight there from the opening screen.
3. Rotate the cutaway, then choose **Living** and **Golden**. Drag to look around. Walk with WASD, the arrow keys or the touch controls. Try **Kitchen**, **Bedroom**, **Bath** and **Window**.
4. Use **Floor view** to return to the same apartment. Save it in the browser or share its link. An interior link opens the cutaway so the next visitor can choose a room.

| Select an apartment | Explore its layout |
| --- | --- |
| [![An apartment on an isolated floor with its card and SVG plan](docs/images/unit-selection.webp)](docs/images/unit-selection.webp) | [![The Atelier with furniture, separate bathroom and balcony](docs/images/atelier-overview.webp)](docs/images/atelier-overview.webp) |
| **Living room at golden hour** | **Bedroom in daylight** |
| [![Late sun on the sofa, oak flooring and rug](docs/images/atelier-living.webp)](docs/images/atelier-living.webp) | [![Bedroom and courtyard window](docs/images/atelier-bedroom.webp)](docs/images/atelier-bedroom.webp) |

For a quick height comparison, open [floor 2](https://aster-house-lilac.vercel.app/?floor=F02&unit=F02-U03&interior=1) and [floor 12](https://aster-house-lilac.vercel.app/?floor=F12&unit=F12-U03&interior=1) and choose **Window** in each. Both homes face south. The camera uses the selected floor elevation and the same outdoor scene.

## Project status

**12 floors · 48 apartments · 2 floor layouts · 3 apartment types**

| Home | Bedrooms | Area | Apartments | Available views |
| --- | ---: | ---: | ---: | --- |
| The Atelier | 1 | 56 m² | 12 | SVG plan, floor model, furnished cutaway and indoor walk |
| The Residence | 2 | 84 m² | 24 | SVG plan and schematic 3D model |
| The Panorama | 3 | 112 m² | 12 | SVG plan and schematic 3D model |

- [x] Browse all 48 homes in 3D or 2D, filter by bedroom count, price and status, save favorites and restore selections by URL.
- [x] Explore six exterior views, a guided flight and five outdoor walking stops. Fullscreen, touch controls and reduced motion are supported.
- [x] Render the neighborhood with landscaped paths, parked vehicles, three lighting presets and local courtyard reflections.
- [x] Open the first furnished layout on demand at all twelve of its placements.
- [ ] Validate the walkthrough on physical phones and improve loading and recovery on slower devices.
- [ ] Add furnished interiors for the two larger plans and let visitors compare saved units side by side.

See the **[prioritized TODO list](TODO.md)** for acceptance checks and [development milestones](EXTENSIONS.md) for the history of the scene.

<details>
<summary>More views of the complex and mobile layout</summary>

| Garden walk | Courtyard entrance |
| --- | --- |
| ![Garden at pedestrian height](docs/images/garden-walk.webp) | ![Market, café terrace and landscaping at the entrance](docs/images/courtyard-entrance.webp) |
| **Golden hour** | **Evening** |
| ![Building A in low sunlight](docs/images/golden-hour.webp) | ![Facade, windows and path lighting after dusk](docs/images/building-evening.webp) |

[Full complex](docs/images/complex-overview.webp) · [Planting and paving](docs/images/garden-detail.webp) · [Parking](docs/images/parking-court.webp) · [Mobile unit card](docs/images/mobile-unit.webp) · [Mobile interior](docs/images/atelier-mobile.webp)

</details>

## Run locally

Use Node.js 22.12+ and npm. CI uses Node.js 22.20.0.

```sh
git clone https://github.com/Tryharder782/aster-house.git
cd aster-house
npm ci
npm run dev
```

Open [the local viewer](http://127.0.0.1:5173/) or [the furnished apartment](http://127.0.0.1:5173/?floor=F04&unit=F04-U03&interior=1). If Vite chooses another port, use the URL it prints. The repository includes the processed assets for the viewer.

## Verification

```sh
npm run typecheck
npm test
npm run build
npx playwright install chrome
npm run test:e2e
npm run test:performance
```

The December 13, 2026 local checks passed **50 unit tests and 25 Chrome scenarios**, including 3D picking, indoor movement, URL history, filters, storage and WebGL recovery. The browser suite emulates phone viewports. Physical device validation is still open. [Verification notes](VERIFICATION.md) include the production build measurement, hardware and limitations. [Raw performance report](artifacts/performance.json).

The browser suites require Google Chrome. Skip the install command if Chrome is present. Playwright starts the dev server on port 5173 and the production preview on 4173. Set `PROPERTY_EXPLORER_DEV_PORT` or `PROPERTY_EXPLORER_PREVIEW_PORT` to override them. The performance check requires a build. [GitHub Actions](.github/workflows/ci.yml) runs the unit suite, type checking, a build and two browser smoke tests for 2D and fallback behavior.

## How it works

| Area | Implementation |
| --- | --- |
| [Apartment data](src/data/) | Metre-based polygons drive the floor models and SVG plans. The Atelier also shares its wall, door and window geometry across views. |
| [Navigation](src/domain/) and [state](src/state/) | Stable unit IDs keep the scene, cards, filters, browser history and favorites in sync. |
| [Exterior](src/scene/) | Instanced geometry, demand rendering, two graphics profiles and local reflection maps. |
| [Interior](src/scene/atelier/) | The detailed model loads separately. It uses generated materials and shares the walking controls with the courtyard. |
| [Interface](src/ui/) | SVG plans, fullscreen controls and recovery when 3D is unavailable. |

After exterior changes, run `npm run bake:reflections` followed by `npm run bake:views` to regenerate the reflection maps, loading poster and amenity images. See [architecture and light](DECISIONS.md#architecture-and-light) for the capture workflow.

[Portfolio case study](PORTFOLIO_CASE.md) · [Engineering decisions](DECISIONS.md) · [Asset licenses and credits](ASSET_LICENSES.md) · [Third-party notices](public/THIRD_PARTY_NOTICES.txt)
