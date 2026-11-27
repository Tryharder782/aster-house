# Aster House case study

**Personal portfolio project · React, TypeScript, Three.js**

A housing browser needs to connect the building a visitor sees with the floor, apartment and plans they can inspect. Aster House connects those views through one catalog of 48 fictional units. Visitors can start with the courtyard, isolate a floor, select an apartment and open the same selection from a share link. The 2D path supports browsing with a keyboard and keeps the catalog accessible if graphics are interrupted.

## Design and engineering

- **One source of geometry.** Metre-based catalog polygons drive the 3D unit footprints and the SVG plans. Checks cover geometric areas, unit references and overlapping bounds.
- **One selection state.** Scene highlights, filters, cards, favorites and URL navigation use stable apartment IDs. Back and forward restore browsing state.
- **Purpose-built architectural visuals.** The scene combines procedural facades, PBR surfaces, landscaped areas, a playground and a café terrace. The courtyard has six exterior viewpoints and separate daylight and evening treatments.
- **Browser rendering.** Lazy-loading and on-demand rendering keep the initial shell independent of the 3D scene. Draw calls for repeated elements are grouped through instancing. Optimized, self-hosted models and a lower-density graphics mode provide options for different devices.
- **Resilience.** Browser scenarios exercise 3D selection, keyboard navigation, touch viewport emulation, corrupt local storage, share links and WebGL context recovery.

## Evidence

The [overview](docs/images/complex-overview.webp), [courtyard entrance](docs/images/courtyard-entrance.webp), [apartment selection](docs/images/unit-selection.webp) and [mobile view](docs/images/mobile-unit.webp) are captures of the working application. The [verification notes](VERIFICATION.md) include measured transfer and startup time, test coverage and device limits. [Asset credits](ASSET_LICENSES.md) document the third-party models and textures.

Catalog prices, availability, buildings and layouts are fictional. Room plans are schematic.
