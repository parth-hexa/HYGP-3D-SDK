# Delivery plan and rollout

Use separate PRs for extraction, adoption and removal. Ticket numbers express dependencies, not calendar estimates. A host integration may proceed once its own prerequisites pass. Keep the old route available until the release gates in [Tests](09-tests.md) pass.

## Foundation

### 00 • Freeze baseline before changing code

Record source commit IDs, package locks, production build reports and a fixture manifest for P, E, D and L. Trace each source-map anchor to live callers. Get one approved, redistributable collar model with required hardware, a synthetic asymmetric pattern, a known font and sample 30 mm template. Inventory production owner, job format and real samples. If absent, use synthetic fixtures for development and flag missing parity evidence. Deliver before screenshots, expected XML/crops, trace timings, network counts and per-route bytes.

### 01 • Establish package boundaries (00)

Create private workspace and packed examples described in architecture. Add export-map, dependency and import-side-effect tests. Build one plain Node import, one Vite client and one Next app with an SSR-safe dynamic boundary. Measure empty baselines. CI must fail when a forbidden import is deliberately introduced. Keep example credentials out of packages.

### 02 • Prove WebGPU feasibility (01)

Build a throwaway vertical slice with one real collar GLB, separate hardware, sRGB asymmetric map, orbit, resize, environment, offscreen transparent and solid captures. Demonstrate actual WebGPU and forced fallback on real hardware. Record renderer versions, unsupported effects, frame timings, readback evidence, device loss behavior and lazy JS ceiling. Test D React 19 upgrade separately. If capture fails, keep the old viewer active while solving readback. Texture and buckle work can continue.

### 03 • Implement scoped cache (01)

Implement typed loader registry, leases, invalidation, budgets and disposal counters. Run the race matrix before wiring model or font loaders. Deliver framework-free tests and an example shared between two components. No manual preload of every variant.

## Independent feature tracks

| Ticket | Needs | Work and exit proof |
| --- | --- | --- |
| 10 | 01 | Port pure placement, crop, strip and UV helpers. Compare all three source policies against frozen inputs. Record every difference. |
| 11 | 03, 10 | Implement browser renderer and bounded decode. Compare nine-cell reference, SVG and optimized path. Pass large-file, cancellation and object URL tests. |
| 12 | 11 | P replace internals of lib/orders/pattern-strip.ts behind a switch. Keep useOrderPatternStripUrl and OrderWebbingBackground contracts, including blank while loading, raw on failure and horizontal repeat. Verify Orders loads no viewer. |
| 13 | 11 | D adapt PatternGridService and ProductStore, then E GeneratedTextureService and TextureUtils in separate PRs. Keep existing Three bindings initially. Compare UV, edits, save/reopen and loader transitions. |
| 20 | 01 | Implement safe SVG input and four-width generation. Add P compatibility wrapper in prepareEngravingUpload. Verify old IndexedDB records, new uploads and atomic failure. |
| 21 | 01 | Extract text normalization, size selection and layout from L. Test SVG and WebP separately. Compare in isolated shadow mode without writes. Roll SVG first, then optional shared WebP layout. |
| 22 | 03, 21 | E render matching engraving surface using resolved fonts, compare with Fabric on the legacy model first. Retain old path for mismatches. |
| 23 | 20, production evidence | Connect actual production consumer only after dimensions, output format and physical import are verified. Add 21 only if production requires generated text. Test all widths as one atomic job. |
| 30 | 02, 03 | Implement viewer ref, status events, binding validator and collar profile. Pass multi-instance, hardware, loading and loss tests using direct URLs. |
| 31 | 30 | Implement capture queue and preset adapters. Demonstrate correct camera restore, alpha, size and payload compatibility under rapid updates. |
| 32 | 30, 11 when generating | P add a client-only preview wrapper inside CollarSummary. Prove interactions, fallback, responsive layout and route split. No capture requirement for initial portal release. |
| 33 | 13, 30, 31 | E migrate collar first behind per-family flags, then cat, leash, martingale, harness and bandana independently. Use existing engraving image until 22 passes. Verify cart, favourites, download, bulk and checkout for each. |
| 34 | 13, 30, compatible D peers | D switch ModelViewer and Canvas3D behind a flag. Keep MobX stores, full-screen loader, edit tools and publish/export controls. Verify both entry screens and reopen saved designs. |
| 40 | per-host adoption | Compare production traces to 00. Remove dead paths and dependencies only for proven consumers. Rebuild with legacy code excluded. Publish changelog, profile versions and rollback target. |

## Host integration details

**P** Resolve a real product/size → profile and approved model URL through host data or a curated manifest. Do not invent a CDN path. Use the most recent still-selected swatch or active upload. Confirm existing hardware display selection from CollarLayout. If ambiguous, propose last still-selected valid material/color for preview only. Never drop selections when saving. When size, profile, hardware, artwork format or WebGPU fallback is unavailable, keep CollarLayout. Display existing upload indication for PDF/TIFF. No 3D surface for inside print until approved. Preserve desktop drag, mobile layout and shop switch reset. Update docs/frontend-flows/modules/my-custom-products.md, orders.md, order-preview.md and requests-and-caching.md as applicable in each behavior-changing PR. Follow WORKFLOW.md for any shared layout edits.

**D** Translate observables into plain props using an observer boundary. Keep shop and pattern bootstrap in host. For each active revision coordinate glb and texture with LoadingManager (false pending, true done). Settle failure paths with an error UI. Prevent old jobs clearing the current loader. Test super admin, shop link, Load Pattern, full screen and product changes. Preserve any orthographic views and texture exports. Update loader docs if behavior changes.

**E** Build adapter beside CanvasPanel. Resolve route/product mismatch before mounting. Map modelPath, plasticModelPath and metalModelPath to the selected assembly. Preserve user controls and camera feature transitions. Bridge ref calls behind Design3DManager until all callers migrate. Keep checkout locks, API uploads and scene switching in host. Roll back viewer and capture together if their revisions cannot match.

**L** Keep existing service response types and routes. Start with test-only comparisons. Use a separate cache prefix and object path for canary outputs. Verify old reads during rollback. Never replay production jobs or mutate existing order images as a validation step.

## Decisions to close and rollback

| Decision | Recommended default | Blocks |
| --- | --- | --- |
| Repository, registry and CI credentials | Private workspace, packed local builds first | Cross-repo publication |
| WebGPU fallback policy | Tested WebGL 2 fallback then static preview, strict mode available | Viewer rollout |
| P model catalog and preview size | Explicit approved mapping, otherwise existing card | P 3D enablement |
| D React upgrade | Separate PR before viewer adoption | D viewer only |
| Inside print geometry | Disabled until inner slot and orientation fixtures | Inside print display only |
| Production format and widths | Keep existing process pending importer sign-off | Production cutover |
| Budget thresholds | Freeze after baseline and GPU spike | Release approval |

Use independent host switches for texture, artwork resizing, engraving layout and viewer by product. Default off. Start staff-only, then a small stable cohort, then expand after reviewing errors and performance against control. Record backend, profile, asset type, time to ready, failures, cache hit rate and capture latency without order identifiers or raw URLs. Stop immediately for cross-shop assets, incorrect production dimensions, stale uploads or data loss. Disable affected flag, retire its cache namespace, pin previous package if needed and verify the original workflow. After legacy removal use the previous deployable build. No data migration should be required.
