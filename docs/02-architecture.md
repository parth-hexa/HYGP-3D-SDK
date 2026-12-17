# Architecture and distribution

## Proposed workspace

Create a standalone private TypeScript workspace, provisionally hygp-rendering-sdk, alongside the apps when implementation begins. This plan lives in portal docs for review. Keep one source of truth and publish independent, versioned packages to the team's private npm registry. Until registry access exists, install npm pack tarballs into clean fixture apps and consumer branches. No permanent relative links across repos.

| Package or subpath | Public responsibility | Forbidden runtime imports |
| --- | --- | --- |
| @hygp/viewer-react | Client component, renderer, interaction, capture, model profiles | MobX, router, Next, Fabric, Sharp, either generator |
| @hygp/texture-engine | Pure placement, crop, UV and strip planning | DOM access at import, React, Three, image codecs |
| @hygp/texture-engine/browser | Blob decode, rasterize and encode | React, Three, SVG engraving, Node |
| @hygp/buckle-svg | Validated layout, size profiles and serialization | React, Three, window, Sharp, filesystem |
| @hygp/buckle-svg/browser | Safe browser parser/measurement adapters if needed | Node, viewer, Fabric by default |
| @hygp/buckle-svg/node | Node XML adapter and font measurement bridge if needed | DOM globals, AWS, Redis, Three |
| @hygp/asset-cache | Small support library for scoped leases and in-flight work | React, Three, browser globals at import, app stores |

Three feature packages. The cache is a shared utility, never a fourth required feature. Keep pure entry points free of caching side effects. Browser adapters and viewer can accept the same cache instance. The host resolves URLs, validates entitlements and composes outputs. Pass plain image handles and UV numbers across boundaries. Never pass a Three texture or a MobX store from one package to another. Rendering an image on a model does not require the engine that made it.

## Directory and build contract

- packages/{viewer-react,texture-engine,buckle-svg,asset-cache}/src, tests and explicit package.json exports. Use strict TypeScript, ES modules, declaration files, sourcemaps for internal debugging, published files allowlist and no global registration on import. Mark sideEffects false only after proving imports have no required initialization. Retain the client directive in the viewer build.
- fixtures/{patterns,models,engraving,capture} with metadata, hashes and licenses. examples/{vite-viewer,next-portal,node-buckle} consume packed builds. tools/bundle-report collects resolved module IDs, bytes and route network traces. No examples, models, fonts, HDRs, decoders or test images in distributed JS.
- Inspect L's actual compiler, packaging and Node target before choosing ESM-only for the server. Provide a tested require condition when needed. Test packaged Lambda cold start. Keep Sharp and font registration in L initially. Browser XML utilities must never import the Node adapter.
- Only the viewer has React, React DOM, R3F and Three peers. Externalize those packages and subpaths. Pin a tested combination in examples and lockfiles. Avoid broad Drei barrels, postprocessing stacks and global Three namespace registration where smaller explicit imports work. Verify WebGPU and addons resolve a single compatible Three core. Fail CI on duplicate renderer or React instances.
- app-adapters stay in the respective hosts. Domain input → authorized selection → immutable render props → optional generated images → viewer. UI, tracking, ordering, persistence, network retries, proxy, upload, Redis and S3 remain outside.

## Compatibility decision

E declares React 19, Fiber 9 and Three 0.182.x. P declares React 19 and Next 16. D declares React 18, Fiber 8 and Drei 9. Target React 19 + Fiber 9 first. Test an isolated Designer upgrade including React DOM, types, Drei, tests, third-party peer compatibility and legacy scene before migrating D. If blocked, ship D's texture integration independently and retain its viewer. Do not force install incompatible peers or bundle private React. See [Fiber installation](https://r3f.docs.pmnd.rs/getting-started/installation).

## Loading and budgets

- P Orders dynamically imports only texture-engine/browser when placement requires processing. Existing backend engraving URLs remain images. P My Custom Products dynamically imports a client wrapper with SSR disabled after product selection and only with a supported manifest. Keep fallback layout dimensions stable. Defer buckle conversion until upload. Verify Next prefetch does not pull the viewer into other routes.
- D/E split viewer at the existing viewer boundary. Preload selected assets after selection, defer secondary variants and export-only code. Avoid eagerly downloading both old and new renderers during rollout.
- Compare clean production builds with identical lockfile inputs except planned changes. Record raw, gzip and Brotli for unique initial chunks, async chunks and actual transferred bytes separately from models. Count peer bytes on first use. Compare old vs new with only one implementation enabled, and also measure the dual-flag rollout build.
- Proposed gates pending baseline review: zero viewer/Three/Fiber bytes on Orders and on pure generation paths, zero Sharp in browsers, zero generator bytes in a URL-only viewer example. Target ≤ 1 KiB gzip increase on unrelated initial routes, ≤ 15 KiB incremental gzip for strip rendering and ≤ 20 KiB for pure buckle logic. Report parser costs separately and in totals. Establish a numeric lazy viewer ceiling from the WebGPU spike before migration. Require a measured decrease on existing heavy routes or document and approve the delta. P gains a new 3D feature, measure its incremental cost explicitly.
- Release prereleases per package, exact-pin during rollout, record profile and cache schema versions in release notes. Changing placement math, font metrics, physical geometry, defaults or output orientation requires a new profile version and fixture review even if types compile.
