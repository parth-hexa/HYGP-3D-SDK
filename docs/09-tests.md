# Verification and release evidence

## Harness and fixtures

Use pure TypeScript tests for math, deterministic fake loaders and clocks for concurrency, browser automation for images and component behavior, and a GPU-capable runner for renderer acceptance. Test packed packages as installed dependencies. Separate the reference implementation from the code under test. Generating expected images with the new implementation defeats parity testing.

Each fixture directory contains input.json, sanitized source assets or authorized retrieval instructions, expected.json, original outputs, baseline host and commit, profile version, environment, hashes and reviewer. Use asymmetric tiles with numbered corners, transparent edges, non-square proportions and a visible seam. Use synthetic text and licensed fonts. Pin browser, OS, GPU, driver, DPR, viewport, lighting, camera and renderer version per visual baseline.

## Required test cases

| ID | Exercise | Expected assertion |
| --- | --- | --- |
| T01 | 100 × 80 identity and example in texture spec | Exact crop coordinates and output sizes. Same result after repeated calls in different order. |
| T02 | JSON/object dataX, malformed, missing, zero, aliases XS/SM/MN/MW/LG, harness and bandana | Matches corresponding source adapter. No NaN, accidental medium collapse or input mutation. |
| T03 | Fractional scale, negative shifts, heightRepeat 2, extreme crop, portrait and landscape | Corner colors and clipping match reference. Strip count and UV values match selected policy. |
| T04 | Aspect 2.49, 2.5, 1600 × 72, Y 0, ±1, ±2 | Threshold inclusive. Full-period rendered strip uses raw. Half shift wraps. Explicit tiles bypass heuristic. |
| T05 | P 100 mixed rows, duplicates, scroll/recycle, failed proxy and slow fetch | Four fetches and two draws maximum, no wrong row, blank until ready, original on failure, object URLs released. |
| B01 | 30 × 12 template, viewBox-only, nonzero origin, unit conversions and conflicting dimensions | Four widths and proportional heights exact within declared numeric precision. Original P bytes preserved. Strict conflicts rejected. |
| B02 | Bad XML, DTD, remote references, event handlers, cyclic use, excessive complexity | Typed rejection before rendering or outbound access. No partial bank entry or file set. |
| B03 | Blank, 1–4 lines, gaps, long MW and narrow glyphs, XML characters, Unicode, multiple fonts | Correct original indices, escaping, baseline, fallback and alignment. Null when empty. No clipping or unexpected external font request. |
| B04 | All L sizes, cat SM/LG, unknown sizes, missing fonts | Exact viewBox, independently compared SVG and WebP orientation, aliases and expected errors. Existing single, list and batch response contracts unchanged. |
| B05 | Import four production artifacts in real target software | Physical measurements within production-approved tolerance, paths, strokes, orientation and approved font representation recorded. No release on browser-only evidence. |
| C01 | 20 simultaneous same-source loads, one abort, all abort, failure then retry | One loader per active key, live consumers succeed, no poisoned promise or double disposal. |
| C02 | Same URL, different scope/version/UV/device, clear by URL during pending and leased use | Correct separation, dependent retirement, old completion ignored, last release disposes once. |
| C03 | TTL, tiny byte budget, eviction, repeated clear/dispose, Strict Mode | Pinned entries survive, reclaimable counts return to baseline after release and clear. |
| V01 | Same GLB in two viewers, different webbing and hardware, fast A → B → A | Shared source, isolated materials and scene graph, final revision only, no old engraving. |
| V02 | Separate hardware GLBs, missing/duplicate mesh, missing UV, hidden/unsupported/supported inside print | Correct visible parts, typed errors, zero hidden artwork fetches, exterior unchanged. |
| V03 | Actual WebGPU, forced WebGL 2, unavailable backend, strict mode, simulated loss | Assert actual backend, one recovery attempt, fallback and settled loaders. WebGL results never substitute for WebGPU evidence. |
| V04 | Resize to zero and back, DPR changes, touch, orbit, reduced motion, repeated unmount | No stretched view, stuck input, idle animation loop, unowned workers or listeners. |
| S01 | All capture presets, solid/transparent/image backgrounds, non-square source | Decode Blob. Assert MIME, dimensions, alpha, corner orientation, no UI, correct framing and nonblank product pixels. |
| S02 | Capture during asset changes, double clicks, timeout, CORS failure, unmount and device loss | Deterministic rejection or correct revision, no stale upload, camera and controls restored, queue recovers. |
| S03 | E checkout with and without leash, create order, favourites and save | Expected File names and types, scene restored on failures, branded output matches old composition. |
| H01 | P select/remove multiple swatches, upload, change hardware, resize, save/reload, switch shop | Preview follows selection. All saved combinations intact, existing records readable, no cross-shop asset. |
| H02 | D edit scale/offset, swap size, load pattern, save/reopen, alternate entry routes | Stored data unchanged, loader terminates and preview matches. No screenshot substituted for texture export. |
| H03 | L shadow generation, cache hit/miss, failed font, delayed batch and rollback | No production writes in shadow, correct response and namespace isolation. P screenshot polling unaffected. |
| PK1 | Node import without browser globals, Next SSR, browser bundles, Vite peers | Correct exports, no forbidden module paths, duplicate React or renderer instances, or eager GLBs. |

## Comparison and performance gates

- Pure numeric and profile decisions are exact except documented floating point error (proposed absolute tolerance 1e−6 for normalized values). Compare XML structurally and preserve significant text, paths, order, transforms and units. Require deterministic bytes for repeated serialization of the same normalized input.
- For deterministic same-runtime raster fixtures compare decoded RGBA, not compressed bytes. For GPU screenshots first take five identical frames per backend to quantify variance. Freeze a reviewed per-fixture threshold before migration. Save original, candidate, diff and score. Separately check silhouettes, engraving bounds, seam alignment, hardware and alpha. Never mask an entire feature to pass a diff.
- Run cold and warm loads, rapid edits and 50 mount/swap/capture/unmount cycles. Record median and p95 time to ready, capture, peak decoded memory, estimated GPU bytes, in-flight count and transferred assets. Compare the same device and network profile against 00. Check counts after explicit cache clear and GPU completion. Investigate monotonic growth. Require no retained SDK-owned leases, targets or URLs after teardown.
- Run Chromium on a verified WebGPU device plus supported Safari/Firefox and mobile targets from the host support matrix. Record actual renderer or fallback for each. Headless software-only runs cover logic and fallback. Mark unavailable hardware checks pending.
- Attach initial and lazy chunk reports from architecture, dependency trees and actual network traces. Exercise navigation to Orders before and after the viewer route. Initial Orders must never request the viewer.

## Commands and evidence checklist

Commands below are for future implementation branches. Install with each repository's lockfile first. Run from the indicated root. No deploy commands are part of testing.

| Root | Existing checks and additions |
| --- | --- |
| P | npm test, npm run lint, npm run build. Put Vitest cases under adjacent __tests__/*.test.ts. Keep browser tests separate. |
| D | npm test, npm run lint, npm run build. Check both old and upgraded peer sets on their respective branches. |
| E | npm run lint and npm run build. No test script in the inspected manifest. Add adapter tests and browser smoke coverage before switching. |
| L | npm test -- --runInBand engraving, then full Jest and npm run lint. Verify isolated packaged runtime separately. No build script assumed. |
| New SDK | Define typecheck, test, test:browser, test:gpu, build, test:packed and size scripts in 01. Run unit and package checks on every PR and hardware matrix before enabling a renderer release. |

For each ticket attach commit, flags, package and profile versions, executed tests, failures or skips, fixture changes, bundle delta, rollout cohort and rollback rehearsal. Keep tests failing on unreviewed golden changes. A reviewer should be able to reproduce any comparison from the manifest without access to customer data.
