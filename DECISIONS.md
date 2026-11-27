# Engineering decisions

## Catalog, plans and navigation

The catalog defines a 12-floor tower, four apartments per floor and two repeating layouts. Each apartment has a stable ID and one metre-based polygon source for positioning the 3D footprint and drawing the SVG plan. The validator checks references, counts, geometric area and conservative overlap bounds.

The browser URL stores selection and filters. A valid linked unit takes priority over conflicting floor or filter values so shared links still resolve. Favorites use versioned local storage. Invalid records are ignored and unavailable storage falls back to the current visit. If WebGL is unavailable or the graphics context is lost, the same catalog and selection state remain usable in the 2D browser.

## Rendering budget

The 3D scene loads on demand and renders when the view changes. Repeated facade, landscape and vegetation elements use instanced geometry. The two graphics profiles adjust pixel ratio, foliage density and shadows. Camera transitions honor reduced motion and yield to user input.

Selected foliage and figures use optimized self-hosted GLBs. The four files total about 2 MB before compression. Local downloads, source attribution and preparation details are covered in [Asset licenses](ASSET_LICENSES.md).

## Architecture and light

The scene combines a procedural building shell and courtyard with physically based materials and an HDR environment. Standard quality captures an additional local reflection for Building A's frontage. The reflection is cached for each lighting palette. Exterior Day/Evening settings and the neutral apartment view use different lighting setups.

Site paving and the grass mask share dimensions. Grass instances cover the eligible grounds in tiles the renderer can cull outside the camera view. The ground-floor slab uses the podium height from the building catalog. Stair treads, stringers and handrails derive from the playground deck height.

Read the [scene evolution](EXTENSIONS.md) and [verification results](VERIFICATION.md) for more detail.
