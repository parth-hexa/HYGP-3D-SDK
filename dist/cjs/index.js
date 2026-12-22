"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AssetCache = void 0;
// One instance per tenant/session and loader. Keep live leases valid across invalidation.
class AssetCache {
    constructor(load, destroy, estimate, budget = 64 * 1024 * 1024, maxEntries = 80) {
        this.load = load;
        this.destroy = destroy;
        this.estimate = estimate;
        this.budget = budget;
        this.maxEntries = maxEntries;
        this.entries = new Map();
        this.live = new Set();
        this.closed = false;
    }
    retire(e) {
        if (!e.retired) {
            this.entries.delete(e.key);
            e.retired = true;
        }
        if (!e.refs && this.live.delete(e)) {
            if (!e.loaded)
                e.controller.abort();
            e.destroy?.();
        }
    }
    trim() {
        let bytes = this.stats().estimatedBytes;
        for (const e of this.entries.values()) {
            if (bytes <= this.budget && this.entries.size <= this.maxEntries)
                break;
            if (!e.refs) {
                bytes -= e.bytes;
                this.retire(e);
            }
        }
    }
    async acquire(source, signal, 
    // A session may already hold a decoded input. Never retain that input
    // in the cache key or beyond the duration of the load.
    load = this.load) {
        if (this.closed || signal?.aborted)
            throw Error('ABORTED');
        const key = JSON.stringify([source.url, source.version ?? null]);
        let item = this.entries.get(key);
        if (!item) {
            const controller = new AbortController();
            const e = {
                key,
                controller,
                source: { ...source },
                refs: 0,
                bytes: 0,
                loaded: false,
                retired: false,
                promise: Promise.resolve()
                    .then(() => load(e.source, controller.signal))
                    .then((value) => {
                    e.loaded = true;
                    if (e.retired) {
                        this.destroy(value);
                        throw Error('INVALIDATED');
                    }
                    e.destroy = () => this.destroy(value);
                    e.bytes = this.estimate(value);
                    if (!Number.isFinite(e.bytes) || e.bytes < 0)
                        throw Error('Invalid asset size');
                    this.trim();
                    return value;
                })
                    .catch((error) => {
                    this.retire(e);
                    throw error;
                }),
            };
            item = e;
            this.live.add(e);
        }
        const entry = item;
        this.entries.delete(key);
        this.entries.set(key, entry);
        entry.refs++;
        let released = false;
        const release = () => {
            if (released)
                return;
            released = true;
            entry.refs--;
            if (!entry.refs && (entry.retired || !entry.loaded))
                this.retire(entry);
            this.trim();
        };
        return new Promise((resolve, reject) => {
            const cancel = () => {
                release();
                reject(Error('ABORTED'));
            };
            signal?.addEventListener('abort', cancel, { once: true });
            entry.promise.then((value) => {
                signal?.removeEventListener('abort', cancel);
                if (entry.retired) {
                    release();
                    reject(Error('INVALIDATED'));
                }
                else
                    resolve({ value, release });
            }, (err) => {
                signal?.removeEventListener('abort', cancel);
                release();
                reject(err);
            });
        });
    }
    clearCache(filter = {}) {
        for (const e of this.entries.values()) {
            if (filter.url !== undefined && e.source.url !== filter.url)
                continue;
            if (filter.version !== undefined && e.source.version !== filter.version)
                continue;
            this.retire(e);
            if (!e.loaded)
                e.controller.abort();
        }
    }
    dispose() {
        this.closed = true;
        this.clearCache();
    }
    stats() {
        let pending = 0, leases = 0, estimatedBytes = 0;
        for (const e of this.live) {
            pending += Number(!e.loaded);
            leases += e.refs;
            estimatedBytes += e.bytes;
        }
        return { pending, leases, estimatedBytes, entries: this.entries.size };
    }
}
exports.AssetCache = AssetCache;
//# sourceMappingURL=index.js.map