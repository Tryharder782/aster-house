# Aster House TODO

[Current feature coverage](README.md#project-status) · [Verification](VERIFICATION.md) · [Scene milestones](EXTENSIONS.md)

The list is ordered by priority. Each item includes a way to check the result. The [original audit in Russian](PREMIUM_AUDIT_RU.md) covers revision `f0ad41a`. Reproduce historical findings on the current build before changing behavior.

## 1. Make apartment selection reliable

- [ ] **Keep matching homes reachable.** With the filters open, select one bedroom and Available. The current data yields nine homes. Each should be reachable from the results at 1366 × 768 and 390 × 844. Changing a filter must leave the match count and visible selection consistent.
- [ ] **Separate orbiting from selection.** Cover drag, tap and click on the same facade in Chrome tests. Dragging across floors should end on the building. A deliberate click or tap should open the chosen floor once.
- [ ] **Keep the selected home visible.** Check the floor markers, price, plan and back action with the filters expanded and in a short landscape viewport. Make the panel scroll independently where needed.
- [ ] **Preserve navigation intent.** Test a shared filtered 2D link, price edits, Back, Forward and reload. Keep the requested view and avoid creating a history entry for each typed digit.
- [ ] **Recover from missing decorative assets.** Simulate a failed tree, texture and reflection request separately. Keep floor selection usable, allow a retry and keep the selected unit when switching to 2D.

## 2. Validate performance and accessibility

- [ ] **Profile first use and room entry.** Record five cold runs on the same hardware for the poster, the first selectable floor and the first indoor view. Compare direct entry with the route from Building A. Keep the detailed interior out of the initial download. The target median for a selectable floor is 3 seconds on the reference desktop.
- [ ] **Reduce the cost of the exterior.** Break down the main scene bundle, shader preparation and asset transfer. Compare Standard and Light at the same camera positions and record image quality, transferred bytes and time to interaction.
- [ ] **Check physical phones.** On iOS Safari and Android Chrome, enter F04-U03, walk, rotate the screen, return to the floor and reopen a shared link. Record model, OS, browser, graphics profile and any heat or memory issues.
- [ ] **Exercise alternative controls.** Check keyboard focus, screen reader labels, reduced motion and fullscreen exit in Firefox and Safari. Verify the same home can be opened and saved without WebGL.

## 3. Complete the two remaining interiors

- [ ] **The Residence · 84 m² · 24 homes.** Connect the entrance, bathroom, two bedrooms and living area. Keep door openings clear of cabinets. Check the SVG and the furnished model against both floor layouts.
- [ ] **The Panorama · 112 m² · 12 homes.** Separate the entrance and bathroom, provide an accessible route to each bedroom and align the window openings with the facade.
- [ ] **Verify all placements.** For all 48 homes, test area, non-overlapping room polygons, lobby access, furniture clearance and reachable camera stops. Review daylight and evening views from low and high floors.

## 4. Help visitors compare and share

- [ ] **Compare saved homes side by side.** Let visitors compare two apartments by plan, bedrooms, area, floor, sample price and availability. Returning to the catalog should preserve filters and favorites.
- [ ] **Locate a home on the facade.** From a selected unit, highlight its windows on Building A. Return to the same unit and floor without clearing the current search.
- [ ] **Refresh the portfolio walkthrough.** Capture the building, apartment selection, indoor walk and 2D fallback from one verified revision. Include a physical phone result alongside the desktop measurements.

## Completed

- [x] Select Building A floors and apartments using a common 3D and 2D catalog with URL navigation, filters and saved homes.
- [x] Add the courtyard, playground, guardhouse, planting, residents, vehicles and three lighting presets.
- [x] Add the architectural tour, outdoor walking route, fullscreen and reduced-motion alternatives.
- [x] Furnish The Atelier at all twelve placements. Connect indoor walking, five viewpoints, floor-specific window views and shared interior links.
- [x] Cover the furnished walkthrough and return to the catalog with unit and browser tests.
