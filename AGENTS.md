# Rendering SDK maintenance

Start with [README](README.md) and [decisions](docs/10-decisions.md). Treat [01-09](docs/README.md) as the target and test backlog. Check current exports under packages/*/src and each consuming adapter before changing an API.

## Boundaries

- End User is the visual reference. Capture a synthetic failing fixture first. Name a compatibility profile for a verified difference and document the reason, host and rollback. Never silently reinterpret stored dataX, size aliases, UV orientation, font metrics, mm sizes or output format.
- Hosts contain no 3D, texture or buckle code. They import this SDK and never three, @react-three/*, camera-controls or postprocessing. tools/check-host.mjs enforces it.
- Keep app stores, auth, URLs, billing, APIs, uploads, routing, databases and domain selection in their host. Never log customer artwork, engraving, identifiers or signed links. Keep tests synthetic. Never commit models, credentials, fonts, production data or generated dist.
- Only viewer-react uses React, Fiber, Three or MobX. Keep them external peers. Use the client directive on canvas entries. Keep texture and buckle roots Node-safe. Keep DOM work in browser subpaths. The optional WebGPU module needs modern subpath resolution. Use the standard canvas for existing effects and captures.
- Use literal mesh spellings in profiles.ts, including Stiches and Martingle. Preserve parent transforms and isolate mutable maps. Validate bindings before displaying a model. Never guess inside print UVs or model URLs. Avoid disposing another owner's geometry, material or sampler.
- Cache instances belong to a loader and session. Include tenant, full URL and revision in identity. Release every lease, including stale completions. Dispose the cache on teardown. Use one capture queue per camera owner, reject stale results and restore controls on failure.
- Keep the portal Orders route free of Three. Never import a viewer from the pure packages. Maintain the remote engraving and screenshot queue contracts. No production laser cutover until the importer and physical widths pass the approval gates in docs/05-buckle.md.

## Source ownership

- Inspect viewer-react hardware, harness, stitches, pattern and engraving modules before changing the viewer. Do not restore EffectObj, local material factories or texture transform hooks.
- packages/viewer-react/profiles/viewer is the only viewer profile. Features are opt-in through ViewerOptions and default off. Only profiles/viewer/engraving may import fabric or @hygp/buckle-svg; tests/viewer.test.mjs walks the core import graph. Apps supply stores and callbacks once through the host typed by host.ts. Never import app code from a profile.
- The build compiles profiles to dist/profiles. Package exports point types at the TypeScript and import at the JavaScript. Keep it that way. Raw TypeScript enums break Vite dev servers while production builds still pass. The SDK build does not type-check profiles, so run tsc in both Vite apps after a profile change.
- Put placement and grid logic in texture-engine. Test changes with both crop profiles. Keep the optional Fabric peer behind @hygp/buckle-svg/fabric. Designer size matching, slider units and strip crops live in texture-engine/src/designer.ts. Saved designs depend on their rounding. Use the buckle root for Node-safe dimensions, fitting and slot logic. Run both engraving suites after layout changes.
- Replace superseded vendor archives when updating the four hosts. Keep prior versions available through Git history.

## Release workflow

1. Use Node 24 and npm 11. Run `npm ci` on a clean checkout. Update tests/render.test.mjs, the affected source, decisions and CHANGELOG together. Keep source maps internal.
2. Keep the workspace root and all four package versions aligned for a coordinated release. Update via `npm version X.Y.Z --workspaces --include-workspace-root --no-git-tag-version`. Check package-lock.json. Never overwrite a tagged archive with changed bytes.
3. Run `npm test` then `npm run pack:all`. From artifacts copy only matching release archives to each app's vendor directory. Use `npm install ./vendor/hygp-<package>-X.Y.Z.tgz` in each app, passing all its new archives together. Commit each host's required archives with its package.json and lockfile when requested. Never create a permanent sibling link or force peers.
4. Verify the app with `node tools/check-host.mjs <path-to-app>`. Open both Vite dev servers as well as running their builds and local tsc --noEmit checks. Run Designer and portal npm test, Next production build and the Lambda engraving suites. Check Orders manifests for viewer leakage. Use docs/09-tests.md for browser, GPU, performance, checkout and production evidence. Keep unverified switches disabled. Record what was actually checked.
5. Review git status, diff and release files. For an authorized SDK release commit only the SDK changes using `release(sdk): vX.Y.Z - summary` and add an annotated `vX.Y.Z` tag at that commit. Verify the tag target. Never move a released tag. Host commits, tag pushes, registry publication and deployment are separate operations.
