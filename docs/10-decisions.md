# Rendering implementation decisions

## Historical baseline through v0.1.4

The end-user app supplies the render settings, material constants, mesh spellings, camera poses, UV transforms, size fallbacks and crop math. A source comparison found differences in placement, mesh filtering, engraving and output format. Keep the host-specific decisions below until the comparison fixtures in [09](09-tests.md) pass.

| Baseline | Integration and remaining host responsibilities |
| --- | --- |
| End User e61e763, React 19.2.4, Fiber 9.5.0, Three 0.182 | CanvasPanel and FloatingLeashPreview use ProductViewer. DesignHardware and DesignWebbing bind store values and CachedAssets to SDK components. MeshManager reads the SDK lists. Design3DManager wraps SDK capture. MobX, product assembly, HDR selection, postprocessing, font loading, feature controls, checkout and uploads stay local. |
| Designer fac10f1, React 18.3.1, Fiber 8.18, Three 0.176 | Canvas3D serves both viewer entries. MaterialManager delegates to DesignerMaterials. The SDK prepares meshes and applies patterns. ProductStore owns load revisions and grid leases. PatternGridService adapts the selected product. Keep thumbnail policy, API bootstrap and save/reopen in the app. |
| B2B portal 26def8c9, Next 16, React 19.2.4 | Orders uses pure placement and dynamically loads only the 2D draw adapter. My Custom Products uses SDK resizing and an optional client-only collar scene. IndexedDB, shop scope, proxy, 4-fetch/2-raster queues, 80-entry strip cache, remote preview polling and order actions stay local. |
| Lambda 46d061e | OrderService imports the CommonJS-compatible buckle root directly. engraving-webp.util uses SDK dimensions, fit and slot layout. Sharp raster composition, 180-degree rotation, font aliases, routes, caching, storage and workers stay local. |

## Historical compatibility choices through v0.1.4

1. Use each host's React, Fiber and Three as peers. Keep the tested React 18/Fiber 8 and React 19/Fiber 9 pairings together. The API composes the existing scene inside one canvas. This avoids a second renderer, MobX dependency or a simultaneous Designer React upgrade. Both apps use antialiasing, linear tone mapping, sRGB and exposure 1.2. Designer keeps perspective logarithmic depth. End User keeps its drawing buffer and the separate transparent leash profile.
2. End User uses nine embedded images. Designer preserves a single definition and nine references. Crop the cloned SVG root so simultaneous calls cannot change one another's viewBox. Coordinates remain fractional. End User uses 1.005 for nonlegacy identity, a 500 px default raster height and a 4096 px ceiling subject to device limits. Harness and bandana legacy transforms use the centered pivot. Designer previously defaulted to a full-grid sampler. Version 0.2.0 removes that option. Saved scale and offsets keep their original units.
3. Designer uses one AssetCache per ProductStore with shop and pattern identity in the version, plus the full URL. The active grid owns a lease and stale work releases its lease. Zero idle retention revokes the URL after its last release. The decoded texture source is weakly keyed by grid. Mutable samplers are cloned per request. Keep existing host caches elsewhere. Callers must invalidate same-URL replacements or supply a new revision.
4. Portal Orders identifies existing wide strips at aspect 2.5 and uses signed Y modulo two. It keeps the raw fallback when processing fails, including over-budget canvases. No renderer is imported by the Orders adapter. For My Custom Products set `NEXT_PUBLIC_HYGP_COLLAR_3D=1`, `NEXT_PUBLIC_HYGP_COLLAR_PREVIEW_SIZE` and the matching `NEXT_PUBLIC_HYGP_METAL_COLLAR_GLB` or `NEXT_PUBLIC_HYGP_PLASTIC_COLLAR_GLB` only after model approval. These public build settings must identify a single preview size and self-contained GLBs. Never put credentials in them. No approved mapping was available here. Use the last selected material and color only for display. Require a unique Web with UVs and a Buckle. The optional scene uses room lighting and orbit controls. It supports finished repeat tiles. Keep the flat card for missing inputs, unsupported fits, inside labels, file or standard marks, unsupported models and render errors. Selection and persistence continue unchanged.
5. Artwork widths 15/20/25/30 mm are separate from Lambda engraving areas. The portal keeps the source upload for 30 mm and saves the three derivatives atomically. `NEXT_PUBLIC_HYGP_STRICT_SVG=1` enables the restricted geometry validator before bank storage. It rejects CSS, references, scripts, external content and unsupported shapes. Keep it off until real templates are checked. The compatibility converter alone is a sizing tool and provides no sanitization. Lambda text preview retains the existing weighted fit, escaping, null semantics, fonts and cat mapping. Production machine output and Fabric replacement need separate verification.
6. End User serializes order and download camera changes per manager. Check canvas, controls and fit mesh before accepting a capture. Restore the same camera on failure. Checkout still owns leash scene readiness. WebP uses quality 0.92 and centered contain at 512 px or 2000 px for download. Missing canvas, unsupported WebP and stale captures return null. The queue cannot detect an artwork-only change on an unchanged mesh. Keep checkout controls locked during capture.
7. The current apps run WebGL. The isolated WebGPU factory waits for initialization, checks the real backend, rejects fallback in require mode and reports loss. It has no production caller. Test actual GPU readback, fallback and postprocessing before enabling it. The portal collar environment uses WebGL PMREM.

## Ownership after removing app copies

End User remains the visual reference. Its former EffectObj components and texture hooks now live as reusable viewer and texture APIs. Apps supply asset loaders, state, readiness callbacks and device limits. Keep the grid and raster operations in texture-engine and all Three sampler mutations in viewer-react. A cached source may be shared across meshes, so give each consumer isolated mutable maps. Include the crop mode, raster height and edge limit in generated texture cache keys.

The optional Fabric entry keeps the browser dependency out of server imports and portal uploads. Fabric and Lambda use the same line slots, including the historical half-gap offset for one line. Each renderer still measures fonts in its own runtime. The portal imports sizing types directly. This migration does not change upload widths, production processing or existing preview flags.

## v0.1.4 profile ownership

This section replaces any statement above that leaves 3D code in an app. Scenes, cameras, loaders, preload hooks and 3D managers now live in viewer-react/profiles. Apps keep stores, API calls, loading screens, uploads, downloads and checkout. Model, HDR and texture files stay in each app's public folder or CDN.

Moved files match the app versions apart from imports. One exception is the Designer slider position on first load. It now uses the same half-up rounding already applied when switching sizes, so a few saved scales show a position that differs by 0.001. Saved values are unchanged until someone edits the pattern. The integer implementation replaced decimal.js after matching it on every 5-decimal scale from 0 to 3.

The download image is still requested as `image/jpg`. Browsers do not support that name and return PNG bytes in a .jpg file. Changing it would change existing output, so it needs a separate decision.

Both Vite apps were opened in Chrome with stubbed APIs and a synthetic collar. Rendering, pattern edits and capture worked. Real models, harness, bandana, martingale, leash and engraving still need a visual check.

## Verification and rollback

The Node suite checks import boundaries, dimensions, crop isolation, Designer references, SVG rejection, lease races, basic model binding, capture and backend selection. A local comparison of the previous Lambda implementation against SDK output covered seven sizes plus unknown, two product types and zero through four lines. All 80 synthetic results were byte-identical. No production jobs were run. In the Next production build the chunk containing the collar binding and WebGL renderer appeared in the Explore Workflows loadable manifest only.

Outstanding evidence includes real authorized GLBs, reference screenshots and approved thresholds, WebGPU hardware and loss testing, browser memory and network traces, mobile interaction, saving and reopening real designs, checkout and bulk captures, packaged Lambda cold start and physical importer approval. The full revisioned viewer ref, inner-surface rendering, GPU cache graph, independent production artwork exporter and Fabric parity remain open in [08](08-plan.md).

Roll back optional behavior by removing the corresponding build setting and rebuilding. For a shared package regression revert the affected host adapter and its lockfile, package manifest and vendor archives together or redeploy the prior app build. No schema migration, queue replay or cross-app deployment is required.

## v0.2.0 single viewer

One `Viewer` replaces the End User and Designer profiles. The End User and Designer profile folders, their `./end-user/*` and `./designer/*` exports, and their subpaths are removed. This is a breaking change for apps that imported them.

- Designer and End User use React 19, Fiber 9, drei 10 and Three 0.182. Both use End User camera framing, harness dragging and pattern cropping. Designer leaves intro rotation, the gesture hint and the size guide disabled.
- Designer passes the original placement to the viewer. For example, a saved scale of 2.5 renders at 2 in both views. Moving the pattern preserves the saved scale of 2.5. Slider units, thumbnail generation and save APIs stay unchanged. The Designer product-store transform tests cover the save path and the SDK explicit placement tests cover the crop.
- Features are opt-in. `DEFAULT_VIEWER_OPTIONS` turns every feature off, so `<Viewer />` renders a plain framed, draggable model.
- Engraving and webbing text live in `viewer/engraving`, the only module that imports Fabric and `@hygp/buckle-svg`. The core graph does not reach it; tests/viewer.test.mjs enforces this.
- `viewer/pattern` is neutral. It holds `PatternSession`, which keeps one grid lease with revision checks. The viewer builds the strip texture, so the session has no texture or update method.
- `flatPattern` is a `Viewer` prop. Loading rules: each Viewer has one load tracker. Every waiting loader holds its kind until its load ends. `materials` opens at a model URL change and closes once its meshes mount. A failed model ends every kind. Placement changes report nothing.
- `collar` (`StaticCollar`) shows one assembled collar and one repeat tile through a static host. It has no app stores.
- Asset names resolve against `assetBasePath` in the host ports.
- Verification: tests/viewer.test.mjs covers flat meshes gating, default options, the import boundary, explicit placement against the dataX result, pattern session races, load tracker reports and the collar strip SVG fixture.
- Rollback: pin `@hygp/viewer-react` 0.1.4 and its matching archives together. Do not mix 0.2.0 viewer with 0.1.x texture or buckle packages.

## v0.2.1 shared lighting and material files

The canonical files live in `packages/viewer-react/assets`. The SDK ships the original 18 files. The Node helper publishes the 13 referenced by the full viewer or the five needed by the static collar. Five legacy files remain in the package only. Update the helper and run the asset tests when changing a map. Generated host directories are ignored by Git. Deploy the generated public files with the app so each browser fetches only the maps it uses. Models, customer patterns and generated previews remain host responsibilities. For rollback restore the previous host config, public files and matching 0.2.0 archives together.

## v0.2.2 flat collar continuity

Repeating a cropped strip at integer V coordinates cut through artwork whenever the crop height differed from one tile. The flat preview now uses one full tile and derives its repeat and offset from the End User crop. The center strip retains its placement, and the surrounding area continues to sample the same artwork. Only the flat view owns this sampler. The 3D cache and saved pattern remain unchanged. The flat collar test covers both crop boundaries, fractional zoom and the scale cap. Roll back by restoring the matching Designer 0.2.1 archives and manifests.

## v0.2.4 live webbing placement

An explicit `placement` is a live edit. `PatternWebbing` loads the map once per source and `place` sets repeat and offset, with no rasterizing or texture upload per slider event. Collar, leash and martingale sample one full tile, as the flat view does since 0.2.2. Harness and bandana keep the full grid and the same UV values as before. Inside V 0 to 1 the tile sampler shows the same crop as the old cropped map. Outside it the artwork continues instead of restarting at the crop edge. The dataX path used by End User still builds cropped maps. The webbing UV range of the real models and the on-screen result still need a visual check. Roll back with the matching 0.2.3 archives and manifests.

## v0.2.5 viewer performance

Designer opts in through the stable performance prop on both viewers. At sustained angular speeds of 0.35 and 2.5 radians per second, the normal and fast scales are 0.90 and 0.85. After 120 ms of quiet the full display DPR returns. The existing maximum of 1.5 and a floor of 1 keep standard-density screens at native resolution. The static flat canvas invalidates on sampler, material, guide, control and sizing changes. Camera orbit leaves the contact shadow intact. Changed visible geometry and harness poses refresh the depth pass and settle to a cached frame.

Capture uses the owning Fiber root and resizes composer buffers before readback. Synchronous snapshots return null while assets are pending. Async captures wait up to 15 seconds for readiness. Existing WebP output sizes, camera presets and screenshot visibility rules remain unchanged.

Raster work is keyed by host, grid identity and crop parameters. Each map releases its lease on disposal. The 64 MiB raster budget excludes active leases from eviction. The source caches use estimated bytes and entry limits, retaining at least the newest source for Suspense retries. Eviction drops references without disposing geometry or maps used by other scenes. These estimates are not hard GPU memory limits.

For rollback remove the performance prop for the three opt-ins, or restore all four matching Designer 0.2.4 archives and manifests. Verify motion, shadow placement and capture parity on reference models before rollout.

## v0.2.6 drag response

Perspective and leash orbit use 55 ms smoothing during pure rotation only. The controls restore the original setting after each update and use it during overlapping zoom. Harness rotation uses exponential damping of 24 per second. Its reset still uses 6. Drag distance, camera limits, flat preview controls and all non-drag timers are unchanged. Roll back with Designer's matching 0.2.5 packages.

## v0.2.7 live placement

Designer enables performance.livePlacement on the 3D and flat viewers. A host-scoped PatternPlacementManager watches the observable placement while maps are bound. Only changes to source identity, mode and plain-webbing visibility invalidate the source observer. The first input wakes the canvases. The next Fiber frame, including a capture frame, applies the latest placement to every registered map. Matching dimensions and projection share UV calculations. Samplers, materials and raster leases remain separate. The last unbind disposes the reaction.

For this mode onPatternBound reports map binding and onPlacementApplied reports a live revision. The latter releases Designer's same-grid readiness wait without starting a new load. Saved dataX viewers and hosts without the flag retain their old path. Disable the flag on both canvases to roll back placement scheduling. Revert Designer and its four matching packages together for a complete rollback.

## v0.2.8 canvas resize

Fiber measures its canvas with react-use-measure, which runs the ResizeObserver through the 50 ms scroll debounce, so a continuous drag never resized it. `ResizeSync` observes the container itself, calls `setSize` and draws before paint. Full `fitToBox` now runs only for a new model, because it rounds rotation to the nearest quarter turn and resets zoom. A resize recomputes the distance for the box recorded at that fit and keeps the zoom ratio. Roll back with the matching 0.2.7 archives and manifests.

## v0.2.9 harness hardware colour

The `/harness-buckle` catalog has one option, Silver: metal `#ececec`, plastic `#000000`. Hosts passed their own swatch colour, which made Designer buckles white and portal buckles gold. The viewer now owns the harness plastic colour; the metal links were already fixed. A Gold or Rose Gold pick in the portal does not recolour a harness. If the harness gains finishes, pass the plastic colour through again. Roll back with the matching 0.2.8 archives and manifests.

## v0.2.11 stretched resize

Since v0.2.8 `ResizeSync` called `setSize` on every step of a drag. That reallocated the multisampled composer, normal, N8AO and bloom targets, about 30 allocations per step, and drew the scene a second time. On a Radeon 740M a Designer pane drag ran at 8 fps.

`ResizeSync` now leaves `state.size` and the drawing buffer alone while the size moves. It sets the canvas CSS size and gives the camera the container's aspect, so the stretch cancels out. The same drag runs at about 75 fps with no allocations. `SETTLED_RESIZE` makes Fiber measure 150 ms after the last change, and that is the one real resize. `CameraSync` therefore refits on the camera's aspect, not on `state.size`. The capture barrier calls `settleSize` first, so a capture never reads a stretched buffer. The flat canvas has no post-processing and passes `live` to keep real resizes; stretching it would blur the pattern. Roll back with the matching 0.2.10 archives and manifests.

## v0.2.13 End User harness rotation by default

End User main 2cdacfb has a placeholder canvas. Production 204be3a and staging 537a74f use drag damping 12 and reset damping 6 on Size and Summary. The SDK previously used 24 and retained tilt outside those pages, including the portal where no feature is active. All harness views now use 12 and return pitch to neutral on release while preserving yaw. This supersedes the local 0.2.12 opt-in. Camera presets and other products are unchanged. Tests cover 60 and 120 Hz across preview, Size, Summary and Design. Roll back with the matching 0.2.11 packages.

## v0.2.14 breakaway model lookup

`MeshManager.getMeshGroup` searched the DEFAULT and PLASTIC slots but not BREAKAWAY. Since v0.2.0 the viewer ends the materials load only when that lookup finds the mounted model, so a breakaway cat collar never finished loading. It now uses the same three-slot search as `getVisibleMeshCenter`. Roll back with the matching 0.2.13 packages, which brings the stuck loader back.
