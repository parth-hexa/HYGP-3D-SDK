# Asset cache and ownership

## Contract

Use a Map keyed by canonical identity. A Set can track known URLs, but cannot return a result, deduplicate promises or count active users. Scope an instance to a host session and tenant. Never use an unscoped process-wide singleton in Next or Lambda.

```ts
type Kind = 'glb' | 'image' | 'font' | 'environment' | 'grid' | 'strip' | 'engraving' | 'gpu'
type CacheFilter = { kind?: Kind; url?: string; version?: string }
type Lease<T> = { value: T; release(): void }
interface AssetCache {
  acquire<T>(request: ResourceRequest<T>, signal?: AbortSignal): Promise<Lease<T>>
  clearCache(filter?: CacheFilter): Promise<void>
  stats(): { pending: number; entries: number; leases: number; estimatedBytes: number }
  dispose(): Promise<void>
}
```

createAssetCache({scope, maxBytes, maxEntries, ttlMs, loaders}) creates a cache. ResourceRequest carries a typed loader ID, kind, source identities, transform parameters and optional device owner. Each loader defines load(signal), estimated size and dispose(value). Bind result type to loader ID. Do not let callers reuse a key with a different value type. ViewerHandle.clearCache delegates to its cache. A shared instance affects all its consumers. A viewer without an injected cache creates and disposes a private one if that optional mode is implemented. Initial contract requires injection.

## Identities

- Source key = schema version + scope + resource kind + loader/decoder version + absolute URL including query + content version. Use canonical structured encoding with sorted object fields and ordered arrays. Include relevant authorization partition, never raw tokens in telemetry. Preserve signed query bytes and meaningful fragments. Deduplicate rotating URLs only with an explicit trusted immutable asset ID and version within the same scope.
- File/Blob source = scoped upload ID + revision or content digest. Never use filename alone. Avoid storing full base64 strings in keys. A changed file at the same URL requires a new revision or explicit clear and HTTP revalidation.
- Derived key = ordered source keys + profile and algorithm versions + normalized options. Include crop, UV, raster bounds, font digests, line order, dimensions and output type where they affect the result. Avoid caching personal engraving text by default. If needed use a session-only digest, purge on logout. Never persist screenshots by default.
- GPU key adds renderer/device identity, sampler, color space and format. Share CPU bytes across canvases in scope. Never reuse a GPU allocation across devices. Keep immutable source and mutable per-view scene separate. Maintain a reverse index for dependent keys, including GLB external resources.

## Entry state machine

1. On first miss insert a pending entry synchronously before invoking the loader. Register each subscriber. A second acquire joins that promise. Already aborted requests do no work. On hit move to most recent position and increment a lease before returning.
2. Abort detaches only that subscriber. If no subscribers remain, detach the pending entry and abort its controller. If decoding cannot stop, dispose its eventual value. Reject each waiter exactly once. Remove failed entries for immediate retry. A late finally may remove only the same entry instance.
3. On success check the entry is still current and not retired. Convert live subscribers to leases, record cost and expiry, then enforce budgets. release is idempotent. Distinguish waiting subscribers from leases to avoid double-decrement.
4. clearCache() synchronously detaches matching entries and all derived dependents, rejects pending subscribers with CACHE_CLEARED and aborts orphan loads. Filter fields combine with AND on source entries. Retire active values until last release. The returned promise resolves after detachment and disposal of idle entries. It does not wait for mounted viewers. Next acquire must load afresh. Clearing does not blank a mounted scene or force a React update.
5. On expiry or pressure evict least recently used idle entries first. Never dispose leased resources. Oversized entries can serve current leases without retention. Report pinned pressure and reduce preloads. Start with P's 80-strip cap and measure decoded bytes (RGBA roughly width × height × 4 plus mipmaps). Set explicit mobile and desktop limits from the spike before launch.
6. Revoke owned object URLs only after last consumer, close ImageBitmaps, unregister owned font faces, release decoder workers, dispose owned geometries, textures, materials and targets once. No disposal of host-owned URLs or shared resources by an individual mesh. Avoid independent unbounded loader caches. Audit R3F auto-disposal and Three loader caching.
7. On shop/logout change unmount consumers, dispose the old scope and create a fresh instance. dispose rejects future acquisitions, invalidates pending work and retires active leases. Device loss clears device resources only. Browser HTTP cache, IndexedDB, backend Redis and CDN invalidation remain separate host operations.

**Race test** Start two viewers on A. Abort one, clear A while the other waits, then load a new A before the original completes. Expect one initial fetch, one replacement, no old result published, exactly one late disposal and zero leaked subscribers. Repeat with a live lease and confirm rendering survives clear until release.
