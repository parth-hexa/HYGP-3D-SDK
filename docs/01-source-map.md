# Source map and baseline evidence

All paths relative to the named root. Follow imports from these anchors. Copy representative synthetic inputs and expected outputs into fixtures before extracting algorithms. Keep customer images, pet names, phone numbers, signed links and production tokens out of fixtures.

## P • B2b/B2B-FrontEnd

- Start at docs/frontend-flows/modules/my-custom-products.md, orders.md, order-preview.md, designer.md and requests-and-caching.md under docs/frontend-flows. Check WORKFLOW.md before touching shared editor layouts.
- components/dashboard/explore-workflows/ExploreWorkflowsView.tsx mounts CollarSummary from BethScreenParts.tsx. The left card renders CollarLayout today. Adding a canvas requires a model source, selection policy and a fallback. No Three dependency in the portal manifest. Keep the resizer, step navigation, shop-scoped IndexedDB and multi-selection in the host.
- Under that directory, engraving/engraving-upload.ts and engraving/SvgSizeConverter.ts preserve a 30 mm upload and derive three widths. EngravingMark reads variant URLs. app/(dashboard)/generate-buckle-svg/page.tsx is a placeholder. Do not treat it as a running production generator.
- components/dashboard/orders/use-order-pattern-strip.ts → lib/orders/pattern-strip.ts handles the repeated background. Trace callers for list and editor. Record actual CSS repeat, sizing and behavior while loading. Preserve image proxy selection and queue limits.
- lib/api/engraving-preview-{batch,queue,cache}.ts and app/api/orders/engraving-previews/route.ts handle remote previews. lib/orders/order-image-screenshot-queue-manager.ts and hooks/orders/use-order-image-screenshot-polling.ts handle a separate order image lifecycle. Neither requires a canvas per row.

## E • hygp-end-user

- src/components/Viewer/Canvas/CanvasPanel.tsx, RenderModelByComponent.tsx, LoadCollar/, LoadMartingale/, LoadBandana/, EffectObj/ and CameraFeatureAnimation.tsx define rendering and interactions. Trace every product branch before replacing it. Inventory camera targets, lighting, postprocessing, stitching, webbing text, size guide and separate leash views.
- src/state/design3d/managers/{meshNames,MeshManager,CameraManager,Engraving3Dmanager}.ts and src/state/product/managers/{BuckleManager,EngravingManager,TextureManager}.ts connect variant state to meshes. Engraving uses a Fabric canvas service (filename has a space before .ts). Snapshot its raster result and mesh orientation. Verify any additional SVG path independently.
- src/utils/TextureUtils.ts, src/services/GeneratedTextureService.ts and src/hooks/useWebbingTexture.ts cover grid, legacy size mapping and application. Compare generated and supplied assets.
- src/state/design3d/Design3DManager.ts, src/utils/SaveImage.ts and Canvas/Controls/SaveImageButton.tsx under the viewer cover different captures. Trace cart, download and bulk callers separately.

## D • joe-designer/hygp-designer

- Read AGENTS.md and docs/loading-manager.md. src/state/ProductStore.ts processes pattern data. src/services/patternGridService.ts and textureService.ts combine crop, strip and Three behavior. src/state/PatternManager.ts owns editing. Record values before and after save/reopen.
- src/components/Viewer3D/{Canvas3D/Canvas3D,ModelViewer/ModelViewer}.tsx, src/constant/meshFilter.ts, src/state/{Design3DManager,MaterialManager}.ts and src/utils/Utils3D.ts cover GLTF loading, world transforms, allowed meshes, material assignment, cameras and texture export. Check both Viewer and FullScreenViewer. A repeated texture image is distinct from a rendered scene.

## L • B2B-portal-lambda

- src/order/service/order.service.ts uses both src/order/utils/engraving-svg.util.ts and engraving-webp.util.ts. Follow detail, list, single and batch generation independently. Capture XML, WebP, missing preview and pending behavior. Read both .spec.ts files and engraving-font-alias.util.ts.
- src/product/service/screenshot.client.ts, src/product/handlers/screenshot-sweeper.ts and src/pattern/screenshot-callback.router.ts integrate external rendering. Record the payload and callback as compatibility fixtures only.
- The actual production executable, its deployment and its approved output files were not established in these four roots. A comment referencing production dimensions is insufficient to certify a cutting or engraving file. Obtain the real consumer contract before production cutover.
