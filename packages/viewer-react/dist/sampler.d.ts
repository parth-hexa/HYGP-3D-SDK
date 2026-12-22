import * as THREE from 'three';
export declare class TextureConfigurator {
    static configureBase(texture: THREE.Texture): void;
    static configureAnisotropy(texture: THREE.Texture, maxAnisotropy: number): void;
    static configureRepeat(texture: THREE.Texture, x: number, y: number): void;
    static applyUV(texture: THREE.Texture, uv: {
        repeat: [number, number];
        offset: [number, number];
    }, centered?: boolean): void;
}
