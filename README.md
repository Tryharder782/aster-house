# Aster House

[![CI](https://github.com/Tryharder782/aster-house/actions/workflows/ci.yml/badge.svg)](https://github.com/Tryharder782/aster-house/actions/workflows/ci.yml)

[Open the live demo](https://aster-house-lilac.vercel.app/)

An interactive apartment explorer for a fictional residential development. Orbit the 3D courtyard, select a floor and compare apartments using the same catalog in 3D and 2D. Built with React, TypeScript, Three.js, React Three Fiber and Vite.

![Aster House 3D courtyard and the three residential buildings](docs/images/complex-overview.webp)

## Explore

- **48 apartments across 12 floors.** Inspect floor footprints, schematic room plans, bedrooms, area, sample prices and availability in Building A.
- **Search and compare.** Filter by bedrooms, price and availability. Save favorites in the browser and share a link to a specific apartment.
- **Explore the neighborhood.** Switch between six exterior camera presets and Day/Evening lighting. Visit the playground, garden, entrance and café terrace.
- **Use the 2D browser.** Select **2D** in the toolbar, or open `/?view=2d`. The app also offers 2D when WebGL is unavailable or interrupted.

Apartments, prices and availability are fictional. The two neighboring towers are part of the setting.

| Courtyard entrance | Apartment selection |
| --- | --- |
| ![Entrance with market, café terrace and landscaping](docs/images/courtyard-entrance.webp) | ![An apartment selected with its 3D footprint and SVG floor plan](docs/images/unit-selection.webp) |

[See the apartment browser at a mobile viewport](docs/images/mobile-unit.webp).

## Run locally

Use **Node.js 22.12+** and npm. Node.js 22.20.0 matches GitHub Actions.

```sh
npm ci
npm run dev
```

Try floor 03 and apartment **F03-U02** after opening the [local preview](http://127.0.0.1:5173/). You can also jump to the [example apartment](http://127.0.0.1:5173/?floor=F03&unit=F03-U02).

## Checks

```sh
npm run typecheck
npm test
npm run build
npx playwright install chrome
npm run test:e2e
npm run test:performance
```

The browser suites require Google Chrome. The production measurement runs after `npm run build` and serves the build on port 4173 by default. Set `PROPERTY_EXPLORER_PREVIEW_PORT` if that port is occupied. GitHub Actions runs the unit suite, type checking as part of the build, and Chrome smoke tests for the 2D path and WebGL fallback. Full browser and performance results are documented in [Verification](VERIFICATION.md).

## Project structure

| Area | Purpose |
| --- | --- |
| [`src/data/`](src/data/) | Apartment catalog, validation, development layout and planting geometry |
| [`src/domain/`](src/domain/) and [`src/state/`](src/state/) | Filters, share URLs, navigation and favorites |
| [`src/scene/`](src/scene/) | 3D geometry, lighting, exterior cameras, rendering quality and interaction |
| [`src/ui/`](src/ui/) | SVG floor plans and scene error handling |
| [`tests/`](tests/) | Catalog, asset, browser and performance checks |

The floor-plan polygons are shared between the 3D footprints and the SVG plans. The 3D scene loads on demand, reuses instanced geometry for repeated elements, and serves textures and models from the project.

Read the [portfolio case study](PORTFOLIO_CASE.md), [engineering decisions](DECISIONS.md) and [asset credits and terms](ASSET_LICENSES.md). The project source and original artwork are presented as a portfolio. Third-party license notices are shipped [with the app](public/THIRD_PARTY_NOTICES.txt).
