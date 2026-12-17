import { AssetCache, type Lease } from '@hygp/asset-cache';
import { makeAutoObservable, observable, runInAction } from 'mobx';
import type { Texture } from 'three';
import {
  buildAdjustedCollarStripSVG,
  type DesignerGrid,
  designerPlacement,
  processPatternImage,
  renderDesignerCollar,
} from '@hygp/texture-engine/browser';
import { createGridSampler, patternMap } from '@hygp/viewer-react';

import { ProductType } from '../catalog';

export type GridSVGResult = DesignerGrid;
const sampleGrid = createGridSampler();

export const PatternGridService = {
  buildAdjustedCollarStripSVG,
  async createPatternTexture(
    grid: DesignerGrid,
    placement: { scale: number; translateX: number; translateY: number },
    product: ProductType,
  ) {
    const legacy =
      product === ProductType.HARNESS || product === ProductType.BANDANA;
    if (!legacy && import.meta.env?.VITE_HYGP_END_USER_CROP === '1') {
      return patternMap(await renderDesignerCollar(grid, placement));
    }
    return sampleGrid(grid, designerPlacement(grid, placement, legacy), legacy);
  },
  processPatternImage,
};

type Placement = {scale: number; translateX: number; translateY: number};

// Each editor owns one active lease. A superseded request never replaces it.
export class DesignerPatternSession {
  private readonly gridCache = new AssetCache<GridSVGResult>(
    ({ url }) => PatternGridService.processPatternImage(url),
    (grid) => URL.revokeObjectURL(grid.dataUrl),
    (grid) => grid.svgString.length * 2,
    0,
    0,
  );
  private gridLease?: Lease<GridSVGResult>;
  grid: GridSVGResult | null = null;
  texture: Texture | null = null;
  private revision = 0;

  constructor() {
    makeAutoObservable<this, 'gridCache' | 'gridLease'>(this, {
      gridCache: false, gridLease: false, grid: observable.ref, texture: observable.ref,
    });
  }

  clear() {
    this.revision++;
    this.gridLease?.release();
    this.gridLease = undefined;
    this.grid = null;
    this.texture?.dispose();
    this.texture = null;
  }

  async load(url: string | null | undefined, version: string, placement: Placement | null | undefined, product: ProductType, current: () => boolean) {
    this.revision++;
    let lease: Lease<GridSVGResult> | undefined;
    let next: Texture | null = null;
    try {
      if (url) lease = await this.gridCache.acquire({url, version});
      if (current() && lease && placement)
        next = await PatternGridService.createPatternTexture(lease.value, placement, product);
    } catch {
      // A failed raster still leaves the grid available for the flat preview.
      console.warn('Unable to prepare the selected pattern');
    }
    if (!current()) {
      lease?.release();
      if (next !== this.texture) next?.dispose();
      return false;
    }
    return runInAction(() => {
      this.revision++;
      this.gridLease?.release();
      this.gridLease = lease;
      this.grid = lease?.value ?? null;
      if (this.texture === next) return false;
      this.texture?.dispose();
      this.texture = next;
      return true;
    });
  }

  async update(placement: Placement, product: ProductType) {
    if (!this.grid || !this.texture) return false;
    const revision = ++this.revision;
    const next = await PatternGridService.createPatternTexture(this.grid, placement, product);
    return runInAction(() => {
      if (revision !== this.revision) {
        if (next !== this.texture) next.dispose();
        return false;
      }
      if (next !== this.texture) this.texture?.dispose();
      this.texture = next;
      return true;
    });
  }
}
