import * as THREE from 'three';
export class TextureConfigurator {
  static configureBase(texture: THREE.Texture): void {
    texture.flipY = false;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
  }

  static configureAnisotropy(
    texture: THREE.Texture,
    maxAnisotropy: number,
  ): void {
    texture.anisotropy = maxAnisotropy;
    texture.needsUpdate = true;
  }

  static configureRepeat(texture: THREE.Texture, x: number, y: number): void {
    texture.repeat.set(x, y);
    texture.needsUpdate = true;
  }

  static applyUV(
    texture: THREE.Texture,
    uv: { repeat: [number, number]; offset: [number, number] },
    centered = true,
  ) {
    this.configureBase(texture);
    texture.center.setScalar(centered ? 0.5 : 0);
    texture.repeat.set(...uv.repeat);
    texture.offset.set(...uv.offset);
    texture.needsUpdate = true;
  }
}
