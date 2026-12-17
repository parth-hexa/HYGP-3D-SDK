import { configureTexture, type TextureLoadOptions } from '@hygp/viewer-react';
import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';

import { Logger } from '../host';

export class TextureService {
  private static _textureCache = new Map<string, THREE.Texture>();
  private static _envMapCache = new Map<string, THREE.Texture>();
  private static _textureLoader = new THREE.TextureLoader();
  private static _rgbeLoader = new RGBELoader();

  /**
   * Load HDR environment map with caching
   */
  public static async loadHDR(url: string): Promise<THREE.Texture> {
    if (this._envMapCache.has(url)) {
      return this._envMapCache.get(url)!;
    }

    try {
      const texture = await this._rgbeLoader.loadAsync(url);
      texture.mapping = THREE.EquirectangularReflectionMapping;
      this._envMapCache.set(url, texture);
      return texture;
    } catch (error) {
      Logger.error(`[TextureService] Failed to load HDR ${url}: ${error}`);
      throw error;
    }
  }

  /**
   * Load standard texture with configurable options and caching
   */
  public static async loadTexture(
    url: string,
    options: TextureLoadOptions = {},
  ): Promise<THREE.Texture> {
    const cacheKey = `${url}_${JSON.stringify(options)}`;
    if (this._textureCache.has(cacheKey)) {
      return this._textureCache.get(cacheKey)!;
    }

    try {
      const texture = await this._textureLoader.loadAsync(url);

      configureTexture(texture, options);
      this._textureCache.set(cacheKey, texture);
      return texture;
    } catch (error) {
      Logger.error(`[TextureService] Failed to load texture ${url}: ${error}`);
      throw error;
    }
  }
}
