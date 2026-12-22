import * as THREE from 'three';
export class TextureConfigurator {
    static configureBase(texture) {
        texture.flipY = false;
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;
    }
    static configureAnisotropy(texture, maxAnisotropy) {
        texture.anisotropy = maxAnisotropy;
        texture.needsUpdate = true;
    }
    static configureRepeat(texture, x, y) {
        texture.repeat.set(x, y);
        texture.needsUpdate = true;
    }
    static applyUV(texture, uv, centered = true) {
        this.configureBase(texture);
        texture.center.setScalar(centered ? 0.5 : 0);
        texture.repeat.set(...uv.repeat);
        texture.offset.set(...uv.offset);
        texture.needsUpdate = true;
    }
}
//# sourceMappingURL=sampler.js.map