import { AssetCache } from '@hygp/asset-cache';
// Host identity partitions sessions. A fresh decoded grid is a new revision,
// even when it came from the same URL. Only immutable pixels are shared.
export class RasterSession {
    constructor() {
        this.ids = new WeakMap();
        this.next = 0;
        this.cache = new AssetCache(async () => { throw Error('Missing raster loader'); }, () => { }, // HTML images are garbage collected. Each mesh owns its texture.
        ({ image }) => image.width * image.height * 4, 64 * 1024 * 1024, 24);
    }
    async texture(grid, key, signal, build, create) {
        let id = this.ids.get(grid);
        if (!id)
            this.ids.set(grid, id = ++this.next);
        const lease = await this.cache.acquire({ url: key, version: String(id) }, signal, (_, shared) => { shared.throwIfAborted(); return build(shared); });
        try {
            signal?.throwIfAborted();
            const value = lease.value;
            const map = create(value);
            map.addEventListener('dispose', lease.release);
            return { map, width: value.width ?? value.image.width, height: value.height ?? value.image.height };
        }
        catch (error) {
            lease.release();
            throw error;
        }
    }
    clear() { this.cache.clearCache(); }
    stats() { return this.cache.stats(); }
}
const sessions = new WeakMap();
export function rastersFor(host) {
    let session = sessions.get(host);
    if (!session)
        sessions.set(host, session = new RasterSession());
    return session;
}
const owners = new WeakMap();
export function retainRasters(host) {
    owners.set(host, (owners.get(host) ?? 0) + 1);
    return () => {
        const remaining = (owners.get(host) ?? 1) - 1;
        if (remaining)
            owners.set(host, remaining);
        else {
            owners.delete(host);
            sessions.get(host)?.clear();
            // Keep the empty session identity through React StrictMode effect replay.
        }
    };
}
