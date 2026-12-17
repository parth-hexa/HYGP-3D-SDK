# Texture engine implementation

## Boundary and pipeline

```ts
type Placement = { scale: number; translateX: number; translateY: number; heightRepeat: number }
type PlanInput = {
  width: number; height: number; placement: Placement
  sourceKind: 'tile' | 'rendered-strip' | 'auto-portal'
  output: 'portal-cell' | 'designer-strip' | 'cropped-map' | 'legacy-grid'
  product: Product; profileVersion: string
}
type Crop = { sx: number; sy: number; sw: number; sh: number }
type Plan = { kind: 'original' } | {
  kind: 'draw'; crop: Crop; copies: number; uv?: UV
  logicalWidth: number; logicalHeight: number
}
```

Pure exports resolvePlacement(dataX, size, product, policy), planTexture(input), serializeGridSvg(plan, embeddedImage) and computeUV(input, plan). Browser export renderTexture({source, plan, maxEdge, rasterHeight, mime, signal}) returns Promise<Blob> for draw plans. Decode dimensions before planning, reuse the same decoded bitmap for drawing. Return original source directly on original plans. Keep image acquisition and proxy policy injectable. Product and UV are structural data types, never imported from viewer runtime.

### 1. Normalize once

- Preserve raw persisted data. Parse stringified JSON or object rows in a compatibility adapter. Use P's canonicalizePatternSize and resolveCollarStripPlacement as the portal oracle. Harness and bandana use their own arrays. Others use collar. Distinguish MN and MW, handle aliases and malformed numbers. Default missing portal row to (1,0,0,1). Invalid or nonpositive portal scale becomes 1. Reject non-finite explicit plan inputs and nonpositive dimensions, scale or heightRepeat.
- Compare D ProductStore.getMatchingPatternScaleItem and E TextureUtils.parse*SizeEntries, resolveLegacyBandanaEntry, resolveLegacyHarnessEntry and resolveClampedSizeEntry. Freeze exact-match, preferred size, missing size and clamp results by product. Use separate portal-v1, designer-v1 and end-user-v1 adapters where they disagree. No global default that rewrites saved designs.
- Repeat, Mirror and Place once in the portal are artwork fit choices. Only activate a new transform once its current behavior, anchor and edge rules have approved examples. Do not interpret all three as a unit change to scale.

### 2. Plan in source pixels

For a tile W by H, use a virtual grid 3W by 3H. Repeat at (column × W, row × H) for indices 0 through 2. Positive X moves the crop right. Positive Y moves it down. Preserve fractional coordinates until raster output.

```text
sw = W
sh = H * scale * heightRepeat
sx = 1.5 * W - sw / 2 + translateX * W / 2
sy = 1.5 * H - sh / 2 + translateY * H / 2
```

Example for 100 × 80, scale 0.5, X 0.5, Y −0.5 and heightRepeat 1 gives (125, 80, 100, 40). Identity gives (100, 80, 100, 80). Build a reference nine-draw implementation first. For large assets draw only intersections with the nine cells into the output. Clip to the original grid bounds and compare transparent edges against reference. Avoid allocating a full ninefold bitmap. Never mutate a cached SVG document.

### 3. Output policies

| Output | Behavior |
| --- | --- |
| portal-cell | heightRepeat 1. Round sw and sh to nearest pixel, minimum 1. One cell only, CSS repeats it. Preserve hook's raw, loading, failed and cached states. |
| designer-strip | Repeat cropped SVG horizontally ceil(sh / sw) × 4 times. Total width sw × copies. Preserve viewBox and existing encoding at host boundary. |
| cropped-map | E generateTexture defaults to raster height 500. Preserve aspect and configured maximum texture edge. Repeat (sh / sw, 1), offset zero. |
| legacy-grid | Preserve the uncropped grid with the source-specific UV function. No second placement bake. |

P auto-portal classifies W/H ≥ 2.5 as a rendered strip. For a rendered strip ignore scale and X, use Y remainder modulo 2 with its sign. Zero remainder returns original. Otherwise crop full height, scale 1 and X 0 with that Y. Explicit tile classification wins over aspect heuristic. Do not apply this heuristic to D or E.

For D's legacy UV branch with width w and height h of grid and scale s, wide harness/bandana uses (s, s × w/h), otherwise (s × h/w, s). Offset is (X/6,Y/6) and center (0.5,0.5). Keep the other UV branch in patternGridService.ts separate until fixture comparison. Use repeat wrapping, flipY false and sRGB for color maps. The viewer applies the returned UV once. Pin mipmap and filtering choices per source profile.

### 4. Resource management

P starts with four concurrent fetches, two raster slots, 8 s fetch timeout and 80 strip entries. Preserve host proxy and abort semantics. Keep six-decimal placement keys for portal compatibility where appropriate. Include source version, profile, output, raster and UV options. Cache bytes, never an unowned object URL. Decode limits apply before grid allocation. Check dimensions against a configured pixel budget and device limits. Return IMAGE_TOO_LARGE on unsafe work. Release bitmaps in finally. Add a worker only after profiling and comparing browser output.

Test pointer drags with late resolutions. Coalesce updates to the latest frame. Discard old work by revision. Use a UV-only update when no baked crop changes. Recompute the final full-quality output before save or capture. Never persist draft downsampling.
