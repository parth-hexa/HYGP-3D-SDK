import { DesignerMaterials } from '@hygp/viewer-react';
import type * as THREE from 'three';

import { TextureService } from '../services/textureService';
import { ProductType } from '../catalog';
import { Logger } from '../host';
import { LoadingManager } from '../host';

export class MaterialManager {
  private static _sharedEnvMap: THREE.Texture | null = null;
  private static _plasticEnvMap: THREE.Texture | null = null;

  /**
   * Load common HDR environment maps
   */
  public static async initEnvironmentMaps(
    loadingManager?: LoadingManager,
  ): Promise<void> {
    try {
      if (loadingManager) {
        loadingManager.setLoadingState('materialHdr', false);
      }
      if (!this._sharedEnvMap) {
        this._sharedEnvMap = await TextureService.loadHDR(
          '/assets/texture/white1.hdr',
        );
      }
      if (!this._plasticEnvMap) {
        this._plasticEnvMap = await TextureService.loadHDR(
          '/assets/texture/photo_studio_01_1k.hdr',
        );
      }
    } catch (err) {
      Logger.error(`[MaterialManager] Failed initializing env maps: ${err}`);
    } finally {
      if (loadingManager) {
        loadingManager.setLoadingState('materialHdr', true);
      }
    }
  }

  /**
   * Create material for specific mesh based on product type and mesh name
   */
  public static async createMaterialForMesh(
    productType: ProductType,
    meshName: string,
    existingMaterial?: THREE.Material | THREE.Material[],
    patternTexture?: THREE.Texture | null,
    isPlastic = false,
    hardwareColor = '#fdee60',
    plasticColor = '#ececec',
    loadingManager?: LoadingManager,
  ): Promise<THREE.Material | null> {
    await this.initEnvironmentMaps(loadingManager);
    const envMap = this._sharedEnvMap;
    const plasticEnvMap = this._plasticEnvMap;

    return profile.createMaterialForMesh(
      productType,
      envMap,
      plasticEnvMap,
      meshName,
      existingMaterial,
      patternTexture,
      isPlastic,
      hardwareColor,
      plasticColor,
    );
  }
}
const profile = new DesignerMaterials((file, options) =>
  TextureService.loadTexture('/assets/texture/' + file, options),
);
