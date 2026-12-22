// Pattern grid session for an editor. One active grid lease, revision checks so
// a superseded request never replaces the current grid, and exactly-once lease
// release. The viewer builds the strip texture itself, so the session holds
// grids only.
import { AssetCache } from '@hygp/asset-cache';
import { processPatternImage, } from '@hygp/texture-engine/browser';
import { makeAutoObservable, observable, runInAction } from 'mobx';
export class PatternSession {
    constructor(options = {}) {
        this.revision = 0;
        this.grid = null;
        const processImage = options.processImage ?? processPatternImage;
        this.gridCache = new AssetCache(({ url }) => processImage(url), (grid) => URL.revokeObjectURL(grid.dataUrl), (grid) => grid.svgString.length * 2, 0, 0);
        makeAutoObservable(this, {
            gridCache: false,
            gridLease: false,
            revision: false,
            grid: observable.ref,
        });
    }
    /** True once a grid is loaded for the session (the pattern exists). */
    get hasPattern() {
        return this.grid !== null;
    }
    /** Drops the grid and releases its lease. Pending loads are superseded. */
    clear() {
        this.revision++;
        this.gridLease?.release();
        this.gridLease = undefined;
        this.grid = null;
    }
    /**
     * Loads the grid for url. A null or undefined url clears the session. Resolves
     * true when this load's result (grid, or null after a failed image) was applied.
     * Resolves false when a newer load or clear() superseded it, or when current()
     * reports false; the lease it took is released.
     */
    async load(url, version, current = () => true) {
        const revision = ++this.revision;
        if (!url) {
            this.clear();
            return true;
        }
        let lease;
        try {
            lease = await this.gridCache.acquire({ url, version });
        }
        catch {
            // A failed image leaves the grid empty. Details stay out of the log.
            console.warn('Unable to prepare the selected pattern');
        }
        if (revision !== this.revision || !current()) {
            lease?.release();
            return false;
        }
        return runInAction(() => {
            const previous = this.gridLease;
            this.gridLease = lease;
            this.grid = lease?.value ?? null;
            previous?.release();
            return true;
        });
    }
}
