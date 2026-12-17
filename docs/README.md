# HYGP rendering SDK implementation brief

Start with [implementation decisions and rollout](10-decisions.md) and the [package guide](../README.md) for shipped behavior. Documents 01?09 describe the original target and outstanding release gates. Proposed interfaces can differ from the exported declarations. Paths prefixed P, E, D and L use the repository key in [Source map](01-source-map.md).

## Outcome

A user moving the same supported design between applications should see the same pattern placement, hardware and engraving under the same profile. The portal Orders route must work without loading a 3D renderer. A server worker must generate buckle artwork without a browser. An application must be able to supply a pre-rendered texture or engraving without paying for its generator.

| Read in order | Decision or deliverable |
| --- | --- |
| [Source map](01-source-map.md) | What exists, what to snapshot and which assumptions need verification |
| [Architecture and packaging](02-architecture.md) | Distribution, dependency graph, React compatibility, build checks |
| [Viewer contract](03-viewer.md) | Props, mesh profiles, material rules, WebGPU startup and updates |
| [Texture engine](04-texture.md) | Placement, grid math, UV and output policies |
| [Buckle SVG](05-buckle.md) | Artwork widths, engraving layout, browser and server output |
| [Asset lifetime](06-cache.md) | URL identity, concurrent loads, invalidation and GPU disposal |
| [Screenshots](07-capture.md) | Stable frames, image contracts, failures and host adapters |
| [Delivery plan](08-plan.md) | Ordered work, migration, rollback and unresolved decisions |
| [Test plan](09-tests.md) | Fixtures, automated gates, manual checks and evidence |

## Rules for implementers

1. Take one numbered ticket from the delivery plan. Read its source files and adjacent tests again against the actual branch. Record the commit and lockfile versions. These documents describe proposed APIs, not installed imports.
2. Preserve each host's observable behavior first. Use named compatibility profiles for verified differences. Record a before/after fixture and get the responsible product or production reviewer to approve intentional changes.
3. Keep SDK changes separate from consumer rollouts. No coordinated deployment requirement. No new API calls, database fields, screenshot jobs or changes to order permissions by implication.
4. Treat 3D inside print as future capability. The existing choice and persistence must keep working even if a model cannot display it.
5. Complete the matching test gates before enabling a flag. Never mark a browser, physical dimension or production workflow verified from a unit test alone.
