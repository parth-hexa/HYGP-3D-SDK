import {
  createDefaultMaterial,
  createMetalMaterial,
  createPlasticMaterial,
} from './materials.js';
import * as THREE from 'three';

export interface TextureLoadOptions {
  flipY?: boolean;
  wrapS?: THREE.Wrapping;
  wrapT?: THREE.Wrapping;
  repeat?: [number, number];
  colorSpace?: THREE.ColorSpace;
}

export class DesignerMaterials {
  constructor(
    private readonly load: (
      file: string,
      options?: TextureLoadOptions,
    ) => Promise<THREE.Texture>,
  ) {}
  public async createMaterialForMesh(
    productType: string,
    envMap: THREE.Texture | null,
    plasticEnvMap: THREE.Texture | null,
    meshName: string,
    existingMaterial?: THREE.Material | THREE.Material[],
    patternTexture?: THREE.Texture | null,
    isPlastic = false,
    hardwareColor = '#fdee60',
    plasticColor = '#ececec',
  ): Promise<THREE.Material | null> {
    switch (productType) {
      case 'dogCollar':
        return this.createDogCollarMaterial(
          meshName,
          envMap,
          plasticEnvMap,
          existingMaterial,
          patternTexture,
          isPlastic,
          hardwareColor,
          plasticColor,
        );

      case 'harness':
        return this.createHarnessMaterial(
          meshName,
          envMap,
          plasticEnvMap,
          patternTexture,
          hardwareColor,
        );

      case 'bandana':
        return this.createBandanaMaterial(meshName, envMap, patternTexture);

      default:
        return null;
    }
  }

  // --- DOG COLLAR MATERIALS ---
  private async createDogCollarMaterial(
    meshName: string,
    envMap: THREE.Texture | null,
    plasticEnvMap: THREE.Texture | null,
    existingMaterial?: THREE.Material | THREE.Material[],
    patternTexture?: THREE.Texture | null,
    isPlastic = false,
    hardwareColor = '#fdee60',
    plasticColor = '#ececec',
  ): Promise<THREE.Material | null> {
    if (meshName === 'Glass') {
      const plasticLogoTexture = await this.load('plasticLogo.webp', {
        colorSpace: THREE.SRGBColorSpace,
        flipY: false,
      });

      return new THREE.MeshPhysicalMaterial({
        clearcoat: 1,
        clearcoatRoughness: 0,
        envMap: plasticEnvMap,
        envMapIntensity: 1,
        map: plasticLogoTexture,
        metalness: 0,
        reflectivity: 1,
        roughness: 0,
        toneMapped: false,
      });
    }

    // Apply Plastic Material logic for Buckle and Tri_Glide
    if (['Buckle', 'Tri_Glide'].includes(meshName) && isPlastic) {
      const plasticNormalMap = await this.load('PlasticBuckle_normalMap.webp', {
        flipY: false,
        repeat: [60, 60],
        wrapS: THREE.RepeatWrapping,
        wrapT: THREE.RepeatWrapping,
      });
      const plasticMetalnessMap = await this.load(
        'PlasticBuckle_metalnessMap.webp',
        { flipY: false },
      );

      return createPlasticMaterial({
        color: plasticColor,
        envMap: plasticEnvMap,
        metalnessMap: plasticMetalnessMap,
        normalMap: plasticNormalMap,
        roughnessMap: plasticMetalnessMap,
      });
    }

    // Static Black Material for Cat_Buckle on Breakaway
    if (meshName === 'Cat_Buckle') {
      return new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#111111'),
        envMap: plasticEnvMap,
        envMapIntensity: 1,
        metalness: 0,
        roughness: 0.8,
        toneMapped: false,
      });
    }

    // Standard Metal material for other parts (or Buckle if not plastic)
    if (['Buckle', 'D_Ring', 'Tri_Glide'].includes(meshName)) {
      return createMetalMaterial(hardwareColor);
    }

    if (['Web', 'Red', 'Yellow', 'Green'].includes(meshName)) {
      // normalMap: 'webbingNormal.webp', flipY= false, wrapS and wrapT = THREE.RepeatWrapping, repeat.set(0.7, 0.7)
      const normalMap = await this.load('webbingNormal.webp', {
        flipY: false,
        repeat: [0.7, 0.7],
        wrapS: THREE.RepeatWrapping,
        wrapT: THREE.RepeatWrapping,
      });

      return createDefaultMaterial({
        envMap,
        envMapIntensity: 6.5,
        map: patternTexture || null,
        normalMap,
      });
    }

    if (meshName === 'Stiches') {
      // Copy what's already in GLB
      if (Array.isArray(existingMaterial)) {
        return existingMaterial[0].clone();
      }
      return existingMaterial ? existingMaterial.clone() : null;
    }

    if (meshName === 'greenplane') {
      return new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#00e676'),
        opacity: 0.2,
        side: THREE.DoubleSide,
        transparent: true,
      });
    }

    if (meshName === 'yellowplane') {
      return new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#ffeb3b'),
        opacity: 0.2,
        side: THREE.DoubleSide,
        transparent: true,
      });
    }

    if (meshName === 'redplane') {
      return new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#f44336'),
        opacity: 0.2,
        side: THREE.DoubleSide,
        transparent: true,
      });
    }

    return null;
  }

  // --- HARNESS MATERIALS ---
  /** Pull trim slightly toward camera so it wins over coplanar base1 fabric. */
  private static readonly harnessTrimPolygonOffset = {
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -4,
  } as const;

  private async createHarnessMaterial(
    meshName: string,
    envMap: THREE.Texture | null,
    plasticEnvMap: THREE.Texture | null,
    patternTexture?: THREE.Texture | null,
    hardwareColor = '#fdee60',
  ): Promise<THREE.Material | null> {
    if (['base1', 'base1Part'].includes(meshName)) {
      // normalMap: 'base1Normal.webp', flipY= false
      const normalMap = await this.load('base1Normal.webp', { flipY: false });

      return createDefaultMaterial({
        envMap,
        envMapIntensity: 6.5,
        map: patternTexture || null,
        normalMap,
        side: THREE.DoubleSide,
      });
    }

    if (meshName === 'base2') {
      // normalMap: 'base2Normal.webp', flipY= false
      const paddingNormalMap = await this.load('base2Normal.webp', {
        flipY: false,
      });

      return new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#000000'),
        envMap,
        envMapIntensity: 6.5,
        metalness: 0.5,
        normalMap: paddingNormalMap,
        normalScale: new THREE.Vector2(30.5, -30.5),
        roughness: 1,
        side: THREE.DoubleSide,
        toneMapped: false,
        ...DesignerMaterials.harnessTrimPolygonOffset,
      });
    }

    if (meshName === 'bottom') {
      // bottomNormalMap: 'bottomNormal.webp', flipY = false, wrapS & wrapT = THREE.RepeatWrapping, repeat.set(5, 5)
      const bottomNormalMap = await this.load('bottomNormal.webp', {
        flipY: false,
        repeat: [5, 5],
        wrapS: THREE.RepeatWrapping,
        wrapT: THREE.RepeatWrapping,
      });
      // bottomColorMap: 'bottomBasecolor.webp', flipY = false, wrapS & wrapT = THREE.RepeatWrapping, repeat.set(5, 5)
      const bottomColorMap = await this.load('bottomBasecolor.webp', {
        flipY: false,
        repeat: [5, 5],
        wrapS: THREE.RepeatWrapping,
        wrapT: THREE.RepeatWrapping,
      });
      // bottomAoMap: 'bottomAo.webp', flipY = false, wrapS & wrapT = THREE.RepeatWrapping, repeat.set(5, 5)
      const bottomAoMap = await this.load('bottomAo.webp', {
        flipY: false,
        repeat: [5, 5],
        wrapS: THREE.RepeatWrapping,
        wrapT: THREE.RepeatWrapping,
      });
      // bottomMetalnessMap: 'bottomMetallic.webp', flipY = false, wrapS & wrapT = THREE.RepeatWrapping, repeat.set(5, 5)
      const bottomMetalnessMap = await this.load('bottomMetallic.webp', {
        flipY: false,
        repeat: [5, 5],
        wrapS: THREE.RepeatWrapping,
        wrapT: THREE.RepeatWrapping,
      });

      return new THREE.MeshPhysicalMaterial({
        aoMap: bottomAoMap,
        color: new THREE.Color('#e8e8e8'),
        envMap,
        map: bottomColorMap,
        metalness: 0,
        metalnessMap: bottomMetalnessMap,
        normalMap: bottomNormalMap,
        normalScale: new THREE.Vector2(30.5, -30.5),
        roughness: 1,
        side: THREE.DoubleSide,
      });
    }

    if (['dLink', 'aLink'].includes(meshName)) {
      return createMetalMaterial(hardwareColor);
    }

    if (['triGlide1', 'triGlide2', 'buckle1', 'buckle2'].includes(meshName)) {
      // plasticNormalMap: 'PlasticBuckle_normalMap.webp', flipY = false, wrapS & wrapT = THREE.RepeatWrapping, repeat.set(60, 60)
      const plasticNormalMap = await this.load('PlasticBuckle_normalMap.webp', {
        flipY: false,
        repeat: [60, 60],
        wrapS: THREE.RepeatWrapping,
        wrapT: THREE.RepeatWrapping,
      });
      // plasticMetalnessMap: 'PlasticBuckle_metalnessMap.webp', flipY = false
      const plasticMetalnessMap = await this.load(
        'PlasticBuckle_metalnessMap.webp',
        { flipY: false },
      );

      return new THREE.MeshPhysicalMaterial({
        clearcoat: 0.3,
        clearcoatRoughness: 1,
        color: new THREE.Color('#000000'), // Harness buckles are always black plastic
        envMap: plasticEnvMap,
        envMapIntensity: 1,
        metalness: 0,
        metalnessMap: plasticMetalnessMap,
        normalMap: plasticNormalMap,
        normalScale: new THREE.Vector2(0.8, -0.8),
        reflectivity: 1,
        roughness: 1,
        roughnessMap: plasticMetalnessMap,
        toneMapped: false,
      });
    }

    if (meshName === 'glass') {
      // plasticLogoTexture: 'plasticLogo.webp', colorSpace = THREE.SRGBColorSpace, flipY = false
      const plasticLogoTexture = await this.load('plasticLogo.webp', {
        colorSpace: THREE.SRGBColorSpace,
        flipY: false,
      });

      return new THREE.MeshPhysicalMaterial({
        clearcoat: 1,
        clearcoatRoughness: 0,
        envMap: plasticEnvMap,
        envMapIntensity: 1,
        map: plasticLogoTexture,
        metalness: 0,
        reflectivity: 1,
        roughness: 0,
        toneMapped: false,
      });
    }

    if (meshName === 'belts') {
      // normalMapBelt: 'beltNormal.webp', flipY = false
      const normalMapBelt = await this.load('beltNormal.webp', {
        flipY: false,
      });

      return new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#000000'),
        envMap,
        envMapIntensity: 6.5,
        metalness: 0.75,
        normalMap: normalMapBelt,
        normalScale: new THREE.Vector2(30.5, -30.5),
        roughness: 0.75,
        side: THREE.DoubleSide,
        ...DesignerMaterials.harnessTrimPolygonOffset,
      });
    }

    return null;
  }

  // --- BANDANA MATERIALS ---
  private async createBandanaMaterial(
    meshName: string,
    envMap: THREE.Texture | null,
    patternTexture?: THREE.Texture | null,
  ): Promise<THREE.Material | null> {
    if (meshName === 'Base') {
      // bandanaNormalMap: 'Bandana_1K-JPG_NormalGL.webp', flipY = false
      const bandanaNormalMap = await this.load('Bandana_1K-JPG_NormalGL.webp', {
        flipY: false,
      });

      return new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#e8e8e8'),
        envMap,
        envMapIntensity: 6.5,
        map: patternTexture || null,
        metalness: 1,
        normalMap: bandanaNormalMap,
        normalScale: new THREE.Vector2(30.5, -30.5),
        roughness: 0.8,
        side: THREE.DoubleSide,
      });
    }

    if (meshName === 'Stitches') {
      // stitchingNormal: 'Stitches_Normal.webp', flipY = false, wrapS & wrapT = THREE.RepeatWrapping, colorSpace = THREE.SRGBColorSpace
      const stitchingNormal = await this.load('Stitches_Normal.webp', {
        colorSpace: THREE.SRGBColorSpace,
        flipY: false,
        wrapS: THREE.RepeatWrapping,
        wrapT: THREE.RepeatWrapping,
      });

      // stitchingAlpha: 'Stitches_alpha.webp', flipY = false, wrapS & wrapT = THREE.RepeatWrapping, colorSpace = THREE.SRGBColorSpace
      const stitchingAlpha = await this.load('Stitches_alpha.webp', {
        colorSpace: THREE.SRGBColorSpace,
        flipY: false,
        wrapS: THREE.RepeatWrapping,
        wrapT: THREE.RepeatWrapping,
      });

      return new THREE.MeshPhysicalMaterial({
        alphaMap: stitchingAlpha,
        color: new THREE.Color('#ffffff'),
        normalMap: stitchingNormal,
        side: THREE.DoubleSide,
        transparent: true,
      });
    }

    return null;
  }
}

import { designerMeshNames } from './profiles.js';
const TEXTURED_MESH_NAMES = [
  'Web',
  'Red',
  'Yellow',
  'Green',
  'base1',
  'base1Part',
  'Base',
];

export function applyPatternTextureToScene(
  scene: THREE.Group,
  texture: THREE.Texture | null,
): void {
  scene.traverse((child) => {
    if (
      child instanceof THREE.Mesh &&
      child.material &&
      TEXTURED_MESH_NAMES.includes(child.name)
    ) {
      const mat = child.material as THREE.MeshPhysicalMaterial;
      mat.map = texture || null;
      mat.needsUpdate = true;
    }
  });
}

export async function prepareDesignerScene(
  sceneGroup: THREE.Group,
  selectedProductType: Parameters<typeof designerMeshNames>[0],
  orthographic: boolean,
  greenPlaneVisible: boolean,
  materialFor: (mesh: THREE.Mesh) => Promise<THREE.Material | null>,
) {
  const flatGroup = new THREE.Group();
  flatGroup.name = 'FlatSceneGroup';

  const allowedNames = designerMeshNames(selectedProductType, orthographic);

  // Update matrices of sceneGroup to ensure accurate world transforms
  sceneGroup.updateMatrixWorld(true);

  const promises: Promise<void>[] = [];

  sceneGroup.traverse((child) => {
    if (child instanceof THREE.Mesh && allowedNames.includes(child.name)) {
      const meshClone = child.clone(true) as THREE.Mesh;
      meshClone.applyMatrix4(child.matrixWorld);
      meshClone.visible = true;
      if (
        selectedProductType === 'harness' &&
        (child.name === 'base2' || child.name === 'belts')
      ) {
        meshClone.renderOrder = 1;
      }

      if (child.name === 'greenplane' && !greenPlaneVisible) {
        meshClone.visible = false;
      }

      const p = (async () => {
        const customMaterial = await materialFor(child);
        if (customMaterial) {
          meshClone.material = customMaterial;
        }
        flatGroup.add(meshClone);
      })();

      promises.push(p);
    }
  });

  await Promise.all(promises);

  return flatGroup;
}

export function configureTexture(
  texture: THREE.Texture,
  options: TextureLoadOptions,
) {
  if (options.flipY !== undefined) {
    texture.flipY = options.flipY;
  }
  if (options.wrapS) {
    texture.wrapS = options.wrapS;
  }
  if (options.wrapT) {
    texture.wrapT = options.wrapT;
  }
  if (options.repeat) {
    texture.repeat.set(options.repeat[0], options.repeat[1]);
  }
  if (options.colorSpace) {
    texture.colorSpace = options.colorSpace;
  }

  texture.needsUpdate = true;
}
