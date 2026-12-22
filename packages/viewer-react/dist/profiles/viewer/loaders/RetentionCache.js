// Bound only the cache's strong references. Shared GLTF/texture sources
// can still be owned by mounted scenes and must not be disposed on eviction.
export class RetentionCache {
    constructor(limit, estimate, budget = Infinity) {
        this.limit = limit;
        this.estimate = estimate;
        this.budget = budget;
        this.entries = new Map();
        this.used = 0;
    }
    has(key) { return this.entries.has(key); }
    get(key) {
        const item = this.entries.get(key);
        if (!item)
            return;
        this.entries.delete(key);
        this.entries.set(key, item);
        return item.value;
    }
    set(key, value) {
        this.delete(key);
        const bytes = this.estimate(value);
        this.entries.set(key, { value, bytes });
        this.used += bytes;
        // Keep the newest entry even if huge. Suspense must be able to
        // synchronously read a just-completed model on retry.
        while (this.entries.size > 1 &&
            (this.used > this.budget || this.entries.size > this.limit)) {
            this.delete(this.entries.keys().next().value);
        }
    }
    delete(key) {
        this.used -= this.entries.get(key)?.bytes ?? 0;
        return this.entries.delete(key);
    }
}
