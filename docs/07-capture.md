# Screenshot contract

```ts
type CaptureOptions = {
  revision: number
  preset: 'current' | 'order' | 'leash' | 'download'
  width?: number
  height?: number
  mime?: 'image/png' | 'image/webp' | 'image/jpeg'
  quality?: number
  background?: 'transparent' | { color: string } | { image: Asset; fit: 'cover' | 'contain' }
  timeoutMs?: number
  signal?: AbortSignal
}
type CaptureResult = {
  blob: Blob; width: number; height: number; revision: number
  backend: 'webgpu' | 'webgl2'; mime: string
}
```

Return a Blob plus metadata. Files, names, downloads, clipboard, data URLs, uploads and background branding stay with the host. The host owns any object URL it creates. No DOM screenshot, controls, loader, selection handles or size guide in the output.

| Preset | Initial behavior to reproduce |
| --- | --- |
| current | Current camera and drawing buffer dimensions, transparent PNG. Snapshot controls at invocation. |
| order | E takeScreenshot, fit to active fit mesh, azimuth 0.2 and polar π/2.2, centered contain 512 × 512 WebP quality 0.92, #e7e5e5. Convert to preview.webp for existing callers. |
| leash | E src/hooks/useCheckoutPayload.ts switches scene and waits for leash readiness. Use the matching scene revision, 512 × 512 WebP 0.92 with getTotalColumnBackgroundColor() supplied by host. Convert to leash-preview.webp. |
| download | E takeBackgroundScreenshot, 2000 × 2000 WebP 0.92 transparent intermediate. Port its zero-padding fit, rotation, position multipliers and target exactly. composeProductImage adds the back and front artwork. The host names and downloads the file. |

Explicit overrides win. Require positive integer dimensions supplied together, within configured pixel and device limits. Validate quality in [0,1]. Reject transparent JPEG. Match the actual encoder MIME, reject unsupported output instead of renaming PNG bytes. Preserve original aspect and center the contained image. For non-square fixtures confirm framing against the old canvas.

## Deterministic sequence

1. Bind revision at request. Serialize captures per viewer with a bounded queue and a deadline including queue time. Reject stale revisions, excessive queue and unavailable scenes. Use an AbortSignal and a finite timeout. Initial suggestion 10 s aligned with E leash readiness, tune with measured timings.
2. Await required GLB parts, decoded maps, resolved fonts and engraving, environment, material application, final camera and ready revision. Pin leases. Never use fixed sleeps as proof of readiness. If props change during the job reject STALE_REVISION, including immediately before returning the encoded result.
3. Prefer a cloned camera and dedicated offscreen target on the same renderer. Match scene lights, output transform, antialiasing, postprocessing and alpha. Maintain the captured source aspect before contain compositing. Avoid changing visible canvas size, DPR or controls. If a shared renderer state change is necessary, serialize with normal draws, snapshot and restore target, viewport, scissor, clear color, layers and control state in finally.
4. Render explicitly and await supported asynchronous GPU readback for the pinned renderer. Verify row orientation, padding, color encoding and premultiplied alpha using a labeled corner fixture. Handle differences between backends exactly once. Do not rely on preserveDrawingBuffer, a stale canvas or synchronous WebGL APIs. Validate this path in the first spike.
5. Composite the optional background with CORS-readable inputs. Encode via canvas or OffscreenCanvas, check dimensions, MIME and nonempty result. Release buffers, temporary URLs, targets and leases on success, cancellation, encode failure, device loss and unmount. Trigger an interactive redraw if state was touched.
6. Emit stable errors including NOT_READY, STALE_REVISION, TIMEOUT, ABORTED, DEVICE_LOST, UNSUPPORTED_SURFACE, INVALID_SIZE, CORS_OR_DECODE and ENCODE_FAILED. A host decides retry, user message and whether an order can proceed. Never upload a fallback placeholder as a successful render.

## Consumer checks

E checkout, create order, favourites and image save must each preserve payload type and existing error handling. Restore leash active state even on timeout. D Utils3D.getImageUrlFromTexture repeats an image into 2000 square pixels. Keep that as a texture export. P's order screenshot polling and L's remote screenshot service stay independent. A future headless renderer needs a separate environment and job contract decision.
