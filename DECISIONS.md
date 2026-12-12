# Engineering decisions

## Catalog, plans and navigation

The catalog defines a 12-floor tower, four apartments per floor and two repeating layouts. Each apartment has a stable ID and one metre-based polygon source for positioning the 3D footprint and drawing the SVG plan. The validator checks references, counts, geometric area and conservative overlap bounds.

The browser URL stores selection and filters. A valid linked unit takes priority over conflicting floor or filter values so shared links still resolve. Favorites use versioned local storage. Invalid records are ignored and unavailable storage falls back to the current visit. If WebGL is unavailable or the graphics context is lost, the same catalog and selection state remain usable in the 2D browser.

## Rendering budget

The 3D scene loads on demand and renders when the view changes. Repeated facade, landscape and vegetation elements use instanced geometry. The two graphics profiles adjust pixel ratio, foliage density and shadows. Camera transitions honor reduced motion and yield to user input.

Selected foliage and figures use optimized self-hosted GLBs. The four files total about 2 MB before compression. Local downloads, source attribution and preparation details are covered in [Asset licenses](ASSET_LICENSES.md).

## Architecture and light

The opening camera frames Building A against a landscaped neighborhood. B and C reuse the facade modules at the same vertical storey spacing with nine and eight storeys. Only A exposes apartment data. The full site remains accessible through Complex.

The daylight panorama supplies cloud detail and indirect light. A local copy of its radiance data limits the solar peak so the directional light can cast the primary shadows. The shadow map uses 3072 pixels per side in Standard and 1024 in Light, with a smaller area for detail views. The renderer initializes shadow textures before compiling the material programs together. The isolated apartment view retains its own exposure and environment.

The front glass samples one of three 1024 × 512 panoramas captured from the actual courtyard at authoring time. Each reflected view ray is projected through an approximate courtyard box before sampling the active day, golden-hour or evening map. Each map loads on first use. The low sun in Golden casts longer shadows. The skyline, cloud tint, indirect light and foothill haze use the same time preset. The map stays fixed as the camera moves. Light quality and failed probe requests use the sky environment. Window recesses, curtains and warm interiors are shaded in local room coordinates. These rooms suggest depth and do not describe the apartment plans.

Run `npm run bake:reflections` followed by `npm run bake:views` after changing the exterior geometry, materials, lighting or cameras. The commands use local Vite and Chrome to generate the probes, loading poster and amenity previews under `public/assets/views/`. The poster is shown only while the exterior is loading. Verify the rendered gallery and all three lighting modes after regenerating the images.

Site paving and the grass mask share dimensions. Grass instances cover the eligible grounds in tiles the renderer can cull outside the camera view. The ground-floor slab uses the podium height from the building catalog. Stair treads, stringers and handrails derive from the playground deck height.

The new terrace extends the west pavilion pad and connects to the garden walk. The water surface uses a generated normal map and the shared environment light, so inspecting the garden requires no additional render pass or network asset. Flower beds are cut out of the lawn mask and use instanced stems, petals and centers.

The lawn planting uses the same irregular outline for turf exclusion and soil geometry. Instanced perennials fill the low layer. Existing shrub and tree geometry supplies the middle and upper layers. The southern seating pocket connects to the promenade through the same paving layout as the other paths.

## Ground-level detail

Vehicle meshes are swept from profiles in metres. Both body styles use the same wheelbase and sit on the parking surface. Eight material batches per body style share the geometry across paint colours and parking directions. The clearcoat and windscreen share the courtyard reflection maps with the front glazing. Reflections are an approximation, especially at the far end of the car park.

The tree skeleton and leaf placement have separate seeded random streams. Switches to Light retain the main limbs and use fewer, larger sprays. The four imported trees also use leaf positions from the selected geometry level as attachment points. More distant vegetation remains less detailed. Foliage and residents are static so the idle view can keep rendering on demand.

The pedestrian surface uses a continuous pattern of staggered 900 × 450 mm slabs across path intersections. The shader uses screen-space derivatives for fading the joints with distance. Old interlocking pavers remain on the perimeter. Timber grain follows the longest dimension of each batched board. Both asphalt and road paint use the existing local maps. Bench locations are shared with the soft contact patches.

Read the [scene evolution](EXTENSIONS.md) and [verification results](VERIFICATION.md) for more detail.

## Camera and walking

The initial fly-in ends at Building A. The longer Tour follows a curved path with a moving look target. A drag transfers control to the visitor. Resizing the viewport keeps playback progress. Reduced motion disables the introductory flight and turns Tour into six manually selected shots. The viewer requests frames during movement and returns to demand rendering at rest.

The selected floor goes into the URL immediately. The camera approaches the highlighted storey before the isolated floor appears. Following a direct link, choosing a unit or using reduced motion bypasses this approach. Fullscreen uses the browser API where available and expands within the current tab otherwise. Selecting a floor restores access to the catalog panel.

Walk uses a 1.72 m eye height and a 63° vertical field of view. The path bounds come from the paving data. Movement uses small steps and separate axis checks against the path edges and simplified obstacle footprints. Five stops provide a shortcut to each area. The walk covers exterior paths only. The 48 units remain exclusive to Building A.

## The Atelier pilot

The 56 m² one-bedroom layout is the pilot for a more detailed apartment view. There is one placement on each floor. On odd floors the footprint now starts at x = 4 to meet the northeast corner of the facade. On even floors it is turned through 180 degrees at the southeast corner. Both orientations use a short branch of the common hall to reach the entrance. Prices, statuses and IDs are unchanged. The footprint remains 7 × 8 metres. Room polygons, wall segments, window centres, door clearances and primary furniture bounds live in `src/data/atelier.ts`.

The normal floor view uses simplified furniture. Explore interior explicitly isolates the home, preserving the ability to pick another apartment before loading the detailed model. The URL stores `interior=1` only for supported homes. Room and time of day are local controls. Sharing or reloading an interior opens its overview. The 2D route still provides the SVG plan and card. The project offers a design study and the positions do not constitute construction documentation.

The detailed room model uses instanced geometry and generated surface textures. A two-channel map approximates contact shading near walls and furniture. The overview uses a cutaway shell with lowered walls. At eye level the full-height walls and ceiling return. The directional light for Day and Golden uses a lower, more southerly sun to clear the balcony, with the sky aligned to the same direction. Light levels are illustrative. Window views render the shared courtyard at the selected floor elevation plus the finished floor and eye height. The viewer substitutes the podium and lower mass for the opaque main tower so the interior stays visible. Distant scenery and the reflection in the vanity mirror are approximate.

The apartment and garden reuse one walk controller. Indoor motion is constrained by partitions and furniture. Doors define clear openings and the balcony remains outside the walkable footprint. The five preset views can be selected using the keyboard. Other unit types retain their schematic interiors.
