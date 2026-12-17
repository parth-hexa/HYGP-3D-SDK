import {
  EngravingRenderLine,
  FabricCanvasService,
  TextureResult,
} from '@hygp/buckle-svg/fabric';
import { engravingDimensions } from '@hygp/viewer-react';
import { makeAutoObservable, reaction, runInAction } from 'mobx';

import { CachedAssets } from '../loaders/CachedAssets';
import type { ResolvedViewerPorts, ViewerHost } from '../host';

// Types

export type EngravingConfigLine = {
  text: string;
  fontFamily?: string;
  fontWeight?: string;
  fontUrl?: string;
};

export type EngravingConfig = {
  lines: EngravingConfigLine[];
  width: number;
  height: number;
  fontFamily?: string;
  fontWeight?: string;
};

// Constants

const DEFAULT_FONT_FAMILY = 'Arial';
const DEFAULT_FONT_WEIGHT = 'normal';

export const DEFAULT_ENGRAVING_CONFIG: EngravingConfig = {
  height: 11 * 40,
  lines: [],
  width: 14 * 40,
};

// Manager

export class Engraving3Dmanager {
  private requestId = 0;
  private _refreshTimer: ReturnType<typeof setTimeout> | null = null;
  private static readonly REFRESH_DEBOUNCE_MS = 250;

  /** Hoisted service instance — avoids re-allocation per render. */
  private readonly fabricService = new FabricCanvasService();

  /**
   * LRU texture result cache keyed by content hash.
   * Avoids redundant re-renders when the user types the same text back.
   */
  private static readonly TEXTURE_CACHE_MAX = 10;
  private _textureCache = new Map<string, TextureResult>();

  config: EngravingConfig;
  private _imageUrl: string | null = null;
  private _normalUrl: string | null = null;
  aspect: number;
  loading = false;
  error: string | null = null;

  constructor(
    private readonly libstate: ViewerHost,
    private readonly getPorts: () => ResolvedViewerPorts,
    initialConfig: EngravingConfig = DEFAULT_ENGRAVING_CONFIG,
  ) {
    this.config = {
      ...initialConfig,
      lines: this.cloneLines(initialConfig.lines),
    };
    this.aspect = this.config.width / this.config.height;

    makeAutoObservable(this, {}, { autoBind: true });

    reaction(
      () => this.selectEngravingLines(),
      (lines) => this.setConfig({ lines }),
      { fireImmediately: true },
    );
  }

  // Public API

  get planeMesh() {
    return this.libstate.design3DManager.meshManager.planeMesh;
  }

  get imageUrl() {
    return this._imageUrl;
  }

  get normalUrl() {
    return this._normalUrl;
  }

  private setConfig(partial: Partial<EngravingConfig>): void {
    if (partial.lines?.some((line) => line.fontFamily === undefined)) {
      return;
    }

    this.config = {
      ...this.config,
      ...partial,
      lines: this.cloneLines(partial.lines ?? this.config.lines),
    };

    // Debounce rapid changes (e.g. typing) to avoid redundant renders.
    if (this._refreshTimer !== null) clearTimeout(this._refreshTimer);
    this._refreshTimer = setTimeout(() => {
      this._refreshTimer = null;
      void this.refreshTexture();
    }, Engraving3Dmanager.REFRESH_DEBOUNCE_MS);
  }

  private async refreshTexture(): Promise<void> {
    const id = ++this.requestId;
    this.loading = true;
    this.error = null;

    try {
      const result = await this.buildTexture();

      if (id !== this.requestId) {
        return;
      }

      runInAction(() => {
        this._imageUrl = result.imageUrl;
        this._normalUrl = result.normalUrl ?? null;
        this.aspect = result.aspect;
        this.loading = false;
      });
    } catch (err) {
      if (id !== this.requestId) return;
      runInAction(() => {
        this.loading = false;
        this.error =
          err instanceof Error
            ? err.message
            : 'Failed to generate engraving texture';
      });
    }
  }

  // Private

  private async buildTexture() {
    const {
      lines,
      fontFamily = DEFAULT_FONT_FAMILY,
      fontWeight = DEFAULT_FONT_WEIGHT,
    } = this.config;

    // Derive canvas dimensions from the actual plane mesh so the texture
    // aspect ratio always matches the decal scale exactly.
    const { width, height } = this.getMeshCanvasDimensions();

    // Resolve fonts and build render lines in one pass
    const renderLines = await this.resolveRenderLines(
      lines,
      fontFamily,
      fontWeight,
    );

    // ── P2: check texture cache by content hash ─────────────────────────
    const cacheKey = this.buildTextureCacheKey(renderLines, width, height);
    const cached = this._textureCache.get(cacheKey);
    if (cached) return cached;

    // ── P1: skip normal map on low-end devices ──────────────────────────
    const tier = this.getPorts().detectDeviceTier();
    const skipNormalMap = tier === 'low';

    const result = await this.fabricService.generateEngravingTexture({
      height,
      lines: renderLines,
      skipNormalMap,
      width,
    });

    // ── P2: store in cache (evict oldest if full) ───────────────────────
    if (this._textureCache.size >= Engraving3Dmanager.TEXTURE_CACHE_MAX) {
      const oldest = this._textureCache.keys().next().value;
      if (oldest !== undefined) {
        const evicted = this._textureCache.get(oldest);
        if (evicted) {
          if (evicted.imageUrl !== this._imageUrl) {
            URL.revokeObjectURL(evicted.imageUrl);
          }
          if (evicted.normalUrl && evicted.normalUrl !== this._normalUrl) {
            URL.revokeObjectURL(evicted.normalUrl);
          }
        }
        this._textureCache.delete(oldest);
      }
    }
    this._textureCache.set(cacheKey, result);

    return result;
  }

  /**
   * Builds a cache key from the text content, fonts, and canvas dimensions.
   * Identical inputs produce identical textures so we can skip re-rendering.
   */
  private buildTextureCacheKey(
    lines: EngravingRenderLine[],
    width: number,
    height: number,
  ): string {
    return (
      lines.map((l) => `${l.text}|${l.fontFamily}|${l.fontWeight}`).join(';;') +
      `|${width}|${height}`
    );
  }

  /**
   * Returns canvas pixel dimensions that match the plane mesh bounding box
   * aspect ratio. Falls back to the config dimensions when the mesh isn't
   * loaded yet.
   */
  private getMeshCanvasDimensions(): { width: number; height: number } {
    return engravingDimensions(this.planeMesh, this.config);
  }

  /**
   * Loads any custom fonts, then maps config lines to resolved render lines
   * with concrete fontFamily names ready for Fabric.
   */
  private async resolveRenderLines(
    lines: EngravingConfigLine[],
    defaultFontFamily: string,
    defaultFontWeight: string,
  ): Promise<EngravingRenderLine[]> {
    const fontUrls = [
      ...new Set(lines.map((l) => l.fontUrl).filter(Boolean) as string[]),
    ];

    if (fontUrls.length > 0) {
      const result = await CachedAssets.loadFonts(fontUrls);
      if (result.isError) {
        throw result.error instanceof Error
          ? result.error
          : new Error('Failed to load fonts');
      }
    }

    // Drop trailing empty lines (match legacy behaviour)
    let lastNonEmpty = lines.length - 1;
    while (lastNonEmpty >= 0 && !lines[lastNonEmpty].text.trim()) {
      lastNonEmpty--;
    }
    const activeLines = lines.slice(0, lastNonEmpty + 1);

    return activeLines.map((line) => ({
      fontFamily: line.fontUrl
        ? CachedAssets.getFontFamily(line.fontUrl)
        : (line.fontFamily ?? defaultFontFamily),
      fontWeight: line.fontWeight ?? defaultFontWeight,
      text: line.text || ' ',
    }));
  }

  private selectEngravingLines(): EngravingConfigLine[] {
    const { engravingManager } = this.libstate.designManager.productManager;
    // No engraving state means no lines, as for an empty engraving.
    if (!engravingManager) return [];
    const fonts = engravingManager.availableFonts;

    return engravingManager.lines.map((line) => ({
      fontFamily: line.font !== null ? fonts.get(line.font)?.name : undefined,
      fontUrl: line.font !== null ? fonts.get(line.font)?.font_path : undefined,
      text: line.text,
    }));
  }
  private cloneLines(lines: EngravingConfigLine[]): EngravingConfigLine[] {
    return lines.map((line) => ({ ...line }));
  }

  reset() {
    // Cancel any pending debounced refresh.
    if (this._refreshTimer !== null) {
      clearTimeout(this._refreshTimer);
      this._refreshTimer = null;
    }

    this.requestId = 0;
    this.config = { ...DEFAULT_ENGRAVING_CONFIG, lines: [] };
    this.aspect = this.config.width / this.config.height;
    if (this._imageUrl) {
      URL.revokeObjectURL(this._imageUrl);
      this._imageUrl = null;
    }
    if (this._normalUrl) {
      URL.revokeObjectURL(this._normalUrl);
      this._normalUrl = null;
    }

    // Evict all cached textures to free blob URLs.
    for (const entry of this._textureCache.values()) {
      URL.revokeObjectURL(entry.imageUrl);
      if (entry.normalUrl) URL.revokeObjectURL(entry.normalUrl);
    }
    this._textureCache.clear();

    this.loading = false;
    this.error = null;
  }
}
