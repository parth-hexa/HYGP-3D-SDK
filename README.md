# HYGP rendering SDK

Private npm workspace for End User, Designer, the B2B portal and the order Lambda. The [decision record](docs/10-decisions.md) explains the compatibility profiles, rollout switches and open verification work. See [AGENTS.md](AGENTS.md) before changing the contracts.

## Build and validate

Use Node 24 and npm 11, as used for v0.1.4. From this directory run

```sh
npm ci
npm test
npm run pack:all
```

The build emits ESM, declarations, internal source maps and CommonJS root exports. The viewer's optional collar and WebGPU subpaths are ESM. Packages contain compiled code and package metadata. viewer-react also includes profile TypeScript for the apps' type checks. The app supplies peer packages, models, approved URLs and credentials. No registry or sibling checkout is required to install an app that includes its vendor archives.

| Import | Use |
| --- | --- |
| `@hygp/texture-engine` | `EndUserSizes`, portal placement aliases, `endUserScale`, `planTexture`, `computeUV`, `designerGridUV`, Designer size matching, slider units and crops |
| `@hygp/texture-engine/strips` | `createStripCache`, the bounded portal strip queue and cache |
| `@hygp/texture-engine/browser` | `create3x3GridSVG`, `buildCroppedSVG`, `rasterizeGrid`, `buildAdjustedCollarStripSVG`, `drawCollarStrip` |
| `@hygp/viewer-react` | Fiber canvas profiles, PatternWebbing, hardware, stitches, decals, Designer scene preparation, materials and WebP capture |
| `@hygp/buckle-svg/fabric` | Browser-only FabricCanvasService for engraving and webbing text. Requires the optional Fabric peer. |
| `@hygp/viewer-react/collar` | `CollarViewer`, `CollarScene` and `bindCollar` for a self-contained assembled model |
| `@hygp/viewer-react/end-user/*`, `@hygp/viewer-react/designer/*` | App profiles with scenes, loaders and 3D managers. Call `bindViewer` from `host` before rendering. |
| `@hygp/viewer-react/webgpu` | Experimental async renderer factory for Fiber 9 |
| `@hygp/buckle-svg` | Lambda text preview, size table and proportional sizing for already validated SVG |
| `@hygp/buckle-svg/browser` | `generateArtworkSet` for restricted static SVG geometry |
| `@hygp/asset-cache` | Per-owner async loader, invalidation, reference counts and byte/entry eviction |

## Use finished artwork in a client component

```tsx
'use client';
import { CollarViewer, type CollarProps } from '@hygp/viewer-react/collar';

export function Preview(props: CollarProps) {
  return <div style={{height: 320}}>
    <CollarViewer {...props} />
  </div>;
}
```

Provide a stable error callback, model URL, final image URL, material and resolved color. Mount inside a client error boundary with a static alternative. For a full editor pass the host scene as children to ProductViewer. The generator is optional.

## Compute placement or render server artwork separately

```ts
import { planTexture } from '@hygp/texture-engine';
const plan = planTexture({
  width: 100, height: 80, sourceKind: 'tile', output: 'cropped-map',
  placement: { scale: 0.5, translateX: 0.2, translateY: -0.5, heightRepeat: 2 }
});
// draw from (110, 60), width 100 and height 80
```

```js
const { generateEngravingSvg } = require('@hygp/buckle-svg');
const svg = generateEngravingSvg({ sizeName: 'SM', line1: 'SAMPLE' });
```

Engraving text can be blank, in which case the result is null. Supply only host-approved font names and URLs. Do not inline returned markup into a live page.
