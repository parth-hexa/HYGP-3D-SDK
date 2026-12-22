# Releases

## v0.2.14

- A cat collar with a breakaway buckle no longer stays behind the loader. The model was stored but not found again, so the materials load never ended.

## v0.2.13

- All harness views now use End User drag smoothing and return tilt to neutral on release. No viewer flag is required. Other products retain their existing controls.

## v0.2.12 (local only)

- Added the opt-in endUserHarnessPreview setting for the portal. Dragging follows the End User harness and releasing returns tilt to neutral while preserving horizontal rotation.

## v0.2.11 - unreleased

- Resizing the viewer no longer drops frames. While the size is moving, the 3D view keeps its buffers and stretches the canvas with a matching projection. It reallocates once, 150 ms after the size settles, so it can look slightly soft while growing. The flat pattern view still resizes live.

## v0.2.10 - unreleased

- The contact shadow no longer disappears after a harness size change. A render while the new model was loading saw no model ref and removed the shadow, and nothing restored it. The shadow now reads the model every frame and is sized again whenever the meshes or their geometry change.

## v0.2.9 - unreleased

- A harness always has silver metal links and black plastic buckles, as the End User app does. It no longer takes the colour the host passes, so Designer and the portal preview match.

## v0.2.8 - unreleased

- The viewer resizes and redraws with its container on every frame of a drag. Before, the canvas only resized after the pointer paused.
- A resize keeps the rotation and zoom level and only moves the camera in or out to keep the model framed. It no longer snaps back to a straight view.

## v0.2.7 - unreleased

- Added optional frame-coalesced pattern editing for Designer. A single host reaction applies the latest UV values across both views. Placement changes and mesh binding now report separately in this mode.
- Preview crops accept an abort signal to stop obsolete thumbnail work.

## v0.2.6 - unreleased

- Shortened smoothing for mouse and one-finger orbit and harness drag. Zoom, reset and programmatic camera timing are unchanged.

## v0.2.5 - unreleased

- Added optional rotation resolution scaling, cached contact shadows and demand rendering for the flat preview. Viewer captures render at full display quality before readback.
- Share raster work across views with independent sampler leases, cancel obsolete work and limit retained assets. Reduced mesh lookup, rotation, material, React and preload work.

## v0.2.4 - unreleased

- Pattern zoom and movement now update the 3D webbing live. An explicit placement loads one map per pattern and moves its sampler instead of rebuilding the map, which was cancelled on every slider event and only applied once the drag stopped. dataX placements, thumbnails and saved values are unchanged.

## v0.2.3 - unreleased

- The 3D viewer refits the model when its canvas size changes instead of on `window` resize. Hosts that resize the viewer pane no longer need to dispatch a resize event.

## v0.2.2 - unreleased

- Designer flat collar previews now repeat the full pattern tile beyond the center crop. Zoom and movement update the flat sampler without rasterizing a new strip. The 3D sampler, thumbnails and saved values are unchanged.

## v0.2.1 - 2026-12-17

- Shared HDRs and texture maps now ship in `@hygp/viewer-react`. Run `copyViewerAssets` from the Node-only `@hygp/viewer-react/assets` entry during development and build. The default asset URL changes from `/assets/texture/texture` to `/hygp-viewer`. Explicit `assetBasePath` overrides still work.

## v0.2.0 - 2026-12-17

- Breaking: removed the End User and Designer profiles and their `@hygp/viewer-react/end-user/*` and `@hygp/viewer-react/designer/*` exports. One `Viewer` in `@hygp/viewer-react/viewer` replaces them. Every feature in `ViewerOptions` is opt-in and defaults off.
- Added exports `@hygp/viewer-react/viewer`, `/viewer/pattern`, `/viewer/host` and `/viewer/engraving`. Engraving is the only module that imports Fabric and `@hygp/buckle-svg`.
- Added `assetBasePath` in the host ports. Bare asset names resolve against it.
- Added static collar props on `StaticCollar` (`modelUrl`, `textureUrl`, `material`, `color`, `fallback`, `onError`) for hosts that show one assembled collar.
- Moved the pattern session into `viewer/pattern`. `PatternSession.load(url, version, current)` holds the grid only and resolves false when superseded. The session no longer builds or disposes textures.
- `flatPattern` is a `Viewer` prop, not a viewer option. `DEFAULT_VIEWER_OPTIONS` has five flags.
- Loading reports: each `Viewer` tracks glb, hdr, materialHdr and materials through `onLoading`. The 3D viewer also reports to `host.loading`; the flat canvas reports only to `onLoading` and does not report on placement changes. A failed model ends every kind.
- Removed `bindCollar`. `validateCollarBinding` rejects missing, duplicate, UV-less and array-material collar parts.
- Peers: React and React DOM ^19, Three 0.182.x, Fiber ^9, Drei ^10, camera-controls ^3. Package versions and inter-package pins are 0.2.0.

## v0.1.4 - unreleased

- Moved the remaining End User and Designer scenes, cameras, GLTF, HDR and texture loaders, preload hooks and 3D managers into `viewer-react/profiles`. Apps connect their stores through `bindViewer`.
- Moved the portal strip cache to `texture-engine/strips`, Designer size matching, slider units and thumbnail crops to `texture-engine`, and the download image compositing to `composeProductImage`.
- Added `CollarViewer`, which owns the portal canvas, camera and lost-context handling.
- Profiles ship as compiled JavaScript with TypeScript types.
- `tools/check-host.mjs` rejects direct 3D imports in an app.

## v0.1.3 - 2026-12-17

- Moved End User hardware, harness materials, stitching, decals, webbing and texture generation into the SDK. Added Designer scene and sampler helpers.
- Shared engraving slots and dimensions across Fabric and Lambda. Added an optional Fabric entry and Node-safe WebP layout helpers.
- Removed superseded app components and converters. Existing crop and preview switches retain their defaults.

## v0.1.2 ? 2026-12-17

First coordinated SDK tag. The four private packages use the same release number.

- Extracted End User's canvas settings, mesh lists, webbing and hardware materials, UV configuration, camera poses and WebP capture. Added the optional assembled-collar scene and isolated WebGPU factory.
- Shared the grid, crop, portal placement, Designer strip, size fallbacks and browser rasterization. Added a scoped asset cache with leases, invalidation and disposal.
- Shared Lambda's SVG preview, buckle dimensions and proportional artwork resizing. Added a restricted browser parser.
- Added strict TypeScript builds, npm archives, integration checks and regression tests. See [decisions and open gates](docs/10-decisions.md) before enabling new preview behavior.
