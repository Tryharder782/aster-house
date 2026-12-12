# Aster House case study

**Personal portfolio project · React, TypeScript, Three.js**

A housing browser needs to connect the building a visitor sees with the floor, apartment and plans they can inspect. Aster House connects those views through one catalog of 48 fictional units. Visitors can start with the courtyard, isolate a floor, select an apartment and open the same selection from a share link. The 2D path supports browsing with a keyboard and keeps the catalog accessible if graphics are interrupted.

## Design and engineering

- **One source of geometry.** Metre-based catalog polygons drive the 3D unit footprints and the SVG plans. Checks cover geometric areas, unit references and overlapping bounds.
- **One selection state.** Scene highlights, filters, cards, favorites and URL navigation use stable apartment IDs. Back and forward restore browsing state.
- **Purpose-built architectural visuals.** The scene combines procedural facades, PBR surfaces, landscaped areas, a playground and a café terrace. The courtyard has six exterior viewpoints and three lighting setups. Each setup shares its courtyard reflection map between glass and vehicles.
- **Two ways to explore.** A skippable camera move introduces Building A. The visitor can fly over the gardens, switch to a [pedestrian view](docs/images/garden-walk.webp) on the same model and return to select a floor. Reduced motion replaces the flight with individual viewpoints.
- **Browser rendering.** Lazy-loading and on-demand rendering keep the initial shell independent of the 3D scene. Draw calls for repeated elements are grouped through instancing. Optimized, self-hosted models and a lower-density graphics mode provide options for different devices.
- **Resilience.** Browser scenarios exercise 3D selection, keyboard navigation, touch viewport emulation, corrupt local storage, share links and WebGL context recovery.

## From a floor plan to a room

The [Atelier cutaway](docs/images/atelier-overview.webp) shows what fits inside 56 m². Its entrance connects to the floor lobby. Visitors can follow the route to the bathroom or bedroom, look around the [living area](docs/images/atelier-living.webp) and compare the window outlook at different heights. The same apartment type occurs once per floor. Sharing a link restores the selected home and opens the overview.

The furniture uses repeated meshes with original materials generated on first use. Loading the detailed model separately keeps the main catalog usable without opening an interior. Two- and three-bedroom homes still use simplified cutaways. The lighting is illustrative.

## Evidence

The [daylight](docs/images/building-day.webp), [golden hour](docs/images/golden-hour.webp) and [evening](docs/images/building-evening.webp) views show the main facade and the change from sunlit stone to illuminated window recesses and entry lighting.

A [parking court detail](docs/images/parking-court.webp) shows the two vehicle shapes and their reflections. The [garden view](docs/images/garden-detail.webp) shows the planted borders, patterned stone and pergola. Both frames use the site's renderer with the interface hidden. A dedicated capture camera frames the vehicles.

The [overview](docs/images/complex-overview.webp), [courtyard entrance](docs/images/courtyard-entrance.webp), [apartment selection](docs/images/unit-selection.webp) and [mobile view](docs/images/mobile-unit.webp) are captures of the working application. The [verification notes](VERIFICATION.md) include measured transfer and startup time, test coverage and device limits. [Asset credits](ASSET_LICENSES.md) document the third-party models and textures.

Catalog prices, availability, buildings and layouts are fictional. Room plans are schematic.
