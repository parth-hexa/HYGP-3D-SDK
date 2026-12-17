# React viewer and WebGPU

## Proposed public contract

Types below define observable behavior. Implement shared types once. No raw renderer ref. The host supplies a stable session cache and a monotonically increasing revision for each render-affecting change. Define the capture types in [Screenshots](07-capture.md).

```ts
type Asset = { url: string; version?: string } | { blob: Blob; id: string; version: string }
type UV = { repeat: [number, number]; offset: [number, number]; center: [number, number]; rotationRad: number; flipY: boolean }
type Surface = { image: Asset; uv?: UV }
type Hardware = { material: 'metal' | 'plastic' | 'breakaway'; color: string; model?: Asset }
type Product = 'dog-collar' | 'cat-collar' | 'leash' | 'martingale' | 'bandana' | 'harness'
type ViewerProps = {
  revision: number
  product: Product
  size: string
  profile: ModelProfile
  glbUrl: string
  glbVersion?: string
  textureUrl?: string
  webbing?: Surface
  color?: string
  hardware?: Hardware
  engraving?: Surface
  webbingText?: Surface
  insidePrint?: { visible: false } | { visible: true; surface: Surface }
  environment?: Asset
  camera?: 'fit' | 'buckle' | 'webbing' | 'leash'
  interactive?: boolean
  backend?: 'prefer-webgpu' | 'require-webgpu'
  cache: AssetCache
  onStatus?: (event: StatusEvent) => void
  onError?: (error: ViewerError) => void
}
interface ViewerHandle {
  capture(options: CaptureOptions): Promise<CaptureResult>
  clearCache(filter?: CacheFilter): Promise<void>
  resetCamera(): void
}
```

- Export ProductViewer with a typed ref. Require positive finite dimensions from its parent, reserve the last valid aspect during resizes, defer initialization at zero size. The wrapper supplies accessible description, controls, error boundary and static alternative.
- textureUrl is shorthand for a finished webbing image using profile UVs. Reject both textureUrl and webbing. No image means the profile's default surface. color is webbing base color in #RRGGBB, used only without artwork. Hardware color is a validated finish key resolved by the profile, never guessed from display strings. No hardware means no optional hardware assembly. Reject missing required parts. Default camera fit, interactive true, prefer-webgpu, inside print off.
- Pass only final artwork. No URL fetch for hidden inside print. When requested without an inner mesh, emit UNSUPPORTED_SURFACE warning, leave the outer texture intact and mark readiness as missing that capability. Hosts may fall back to 2D. Reject capture when a requested visible surface is missing. Never infer inside print by flipping the exterior. An actual inner material slot, UV direction, seam rules and approved model fixture are prerequisites.
- The host enforces eligibility for engraving. The profile additionally rejects a supplied engraving on a finish without an engraving slot. No stale metal mark after switching to plastic. No per-order permissions inside the viewer.

## Model profile contract

Build a versioned, immutable manifest per model family and revision from an offline GLB inspection report. Record asset digest, units, up axis, root transform, expected bounds, supported products/sizes, auxiliary GLBs, decoder dependencies and variant compatibility. For each part list exact node path, material index, UV channel, semantic role, required flag, visibility predicate, render order, material parameters and default UV. Include camera projection, position, target, zoom limits, fit mesh, lighting/environment and capture presets. Reject unknown manifest versions.

1. Inventory E's mesh name rules and D's allowlist separately. Account for parent transforms, mirrored nodes, multiple materials, invisible helpers, stitches, trim, glass and engraved plates. Use exact paths for repeated names. Compare world-space bounds to originals. Never flatten then apply the same transform twice.
2. Validate required matches and UVs before committing the scene. Fail missing or ambiguous required bindings with profile and role, warn for optional missing parts. Hide unselected variant geometry. Keep other authored geometry only if listed by the profile.
3. Clone instance hierarchy correctly for skinned assets when present. Share immutable geometry within an owner, isolate mutable material and sampler transforms per instance. Replace only mapped slots. Base artwork uses sRGB, normals and masks use data color space. Preserve physical finish roughness/metalness, alpha and orientation. Clear replaced maps and release leases.
4. Start with a dog collar including separate plastic/metal models. Add cat breakaway, leash and secondary view, martingale, harness and bandana only after per-family tests. Expose supported profiles explicitly. Unknown families retain legacy UX.

## Renderer and lifecycle

Use the async gl factory documented in [R3F Canvas](https://r3f.docs.pmnd.rs/api/canvas) with [Three WebGPURenderer](https://threejs.org/manual/en/webgpurenderer). Import from three/webgpu in the lazy viewer boundary, construct with the supplied canvas and tested options, await init before returning. Register the required object types and TypeScript JSX declarations for the pinned versions. Confirm the actual initialized backend in the spike. navigator.gpu alone is not proof.

- Prefer WebGPU on secure contexts. Allow the renderer's WebGL 2 fallback only in prefer mode after parity testing. Require mode fails closed on fallback. When initialization fails or neither works, dispose partial resources, emit BACKEND_UNAVAILABLE and render the host fallback. Record actual backend and retry count. No silent WebGL-only success in WebGPU CI.
- Inventory WebGL-specific shaders, LUTs, shadows, EffectComposer passes, readback, controls and environment loaders. Rebuild incompatible effects with supported nodes/TSL or a tested material equivalent. Do not plug WebGL-only passes into WebGPU. Check tone mapping, exposure, antialiasing and background alpha on both backends.
- Emit {revision, phase, backend?, warnings} for initializing → loading → applying → ready or failed. Emit ready only after required assets, selected camera and submitted frame match the revision. Errors include revision, stage, stable code, recoverability and sanitized role. Terminal states settle host loaders. Ignore old completions after revision changes.
- Diff props by semantic values. A finish change updates bound materials, a UV edit updates transforms, a model change stages a new group. Retain the old group under a loading indication until atomic swap, with capture disabled. On failure mark the previous frame stale. Preserve orbit during artwork edits. Refit only on model or preset change or reset.
- Render on demand. Invalidate on resize, controls, loads and capture. Tick only during animation/damping. Respect reduced motion by jumping to the final pose. On device loss reject captures, invalidate device entries, attempt one rebuild of the latest revision, then fall back. On unmount remove observers, listeners and frame callbacks, abort unowned work, dispose owned targets and release leases. Test Strict Mode mount cycles.
