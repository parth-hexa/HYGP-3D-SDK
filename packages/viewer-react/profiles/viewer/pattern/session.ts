// Pattern grid session for an editor. One active grid lease, revision checks so
// a superseded request never replaces the current grid, and exactly-once lease
// release. The viewer builds the strip texture itself, so the session holds
// grids only.
import { AssetCache, type Lease } from '@hygp/asset-cache';
import {
  processPatternImage,
  type DesignerGrid,
} from '@hygp/texture-engine/browser';
import type { PatternStripPlacement } from '@hygp/texture-engine';
import { makeAutoObservable, observable, runInAction } from 'mobx';

export type GridSVGResult = DesignerGrid;

/** Saved-unit placement of a pattern on the strip. */
export type PatternPlacement = PatternStripPlacement;

export interface PatternSessionOptions {
  /** Turns an image URL into a grid. Defaults to the texture-engine helper. */
  processImage?: (url: string) => Promise<GridSVGResult>;
}

export class PatternSession {
  private readonly gridCache: AssetCache<GridSVGResult>;
  private gridLease?: Lease<GridSVGResult>;
  private revision = 0;
  grid: GridSVGResult | null = null;

  constructor(options: PatternSessionOptions = {}) {
    const processImage = options.processImage ?? processPatternImage;
    this.gridCache = new AssetCache<GridSVGResult>(
      ({ url }) => processImage(url),
      (grid) => URL.revokeObjectURL(grid.dataUrl),
      (grid) => grid.svgString.length * 2,
      0,
      0,
    );
    makeAutoObservable<this, 'gridCache' | 'gridLease' | 'revision'>(this, {
      gridCache: false,
      gridLease: false,
      revision: false,
      grid: observable.ref,
    });
  }

  /** True once a grid is loaded for the session (the pattern exists). */
  get hasPattern(): boolean {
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
  async load(
    url: string | null | undefined,
    version: string,
    current: () => boolean = () => true,
  ): Promise<boolean> {
    const revision = ++this.revision;
    if (!url) {
      this.clear();
      return true;
    }
    let lease: Lease<GridSVGResult> | undefined;
    try {
      lease = await this.gridCache.acquire({ url, version });
    } catch {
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
