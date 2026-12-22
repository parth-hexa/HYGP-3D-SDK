import { allMeshNames, visibleMeshNamesByProductType, } from '@hygp/viewer-react';
import { makeAutoObservable } from 'mobx';
import * as THREE from 'three';
import { ProductType } from '../../../catalog.js';
const BUCKLE_MESH_NAMES = new Set([
    'Buckle',
    'D_Ring',
    'Tri_Glide',
    'Plane',
    'Cat_Buckle',
    'Glass',
    'glass',
    'Hook',
    'dLink',
    'aLink',
    'buckle1',
    'buckle2',
    'triGlide1',
    'triGlide2',
    'Tri_Glide1',
    'Tri_Glide2',
]);
const WEB_MESH_NAMES = new Set([
    'Web',
    'Web_Text',
    'Leash',
    'base1',
    'base1Part',
    'belts',
    'bottom',
    'base2',
    'Martingle',
    'Base',
]);
const STITCH_MESH_NAMES = new Set(['Stiches', 'Stitches']);
function getBucketName(meshName) {
    if (BUCKLE_MESH_NAMES.has(meshName)) {
        return 'buckleMeshes';
    }
    if (WEB_MESH_NAMES.has(meshName)) {
        return 'webMeshes';
    }
    if (STITCH_MESH_NAMES.has(meshName)) {
        return 'stitchMeshes';
    }
    return null;
}
function createEmptyBuckets() {
    return {
        allMeshes: new Map(),
        buckleMeshes: new Map(),
        stitchMeshes: new Map(),
        webMeshes: new Map(),
    };
}
export class MeshManager {
    constructor(libState) {
        this._collarMeshWithSizeGuide = null;
        this._variantGroups = {
            BREAKAWAY: { group: null, key: null },
            DEFAULT: { group: null, key: null },
            PLASTIC: { group: null, key: null },
        };
        this._meshBuckets = {
            BREAKAWAY: createEmptyBuckets(),
            DEFAULT: createEmptyBuckets(),
            PLASTIC: createEmptyBuckets(),
        };
        this._visibleStates = {
            BREAKAWAY: { center: null, key: null },
            DEFAULT: { center: null, key: null },
            PLASTIC: { center: null, key: null },
        };
        this._libState = libState;
        makeAutoObservable(this, {}, { autoBind: true });
    }
    get collarMeshWithSizeGuide() {
        return this._collarMeshWithSizeGuide;
    }
    get productType() {
        return this._libState.designManager.productManager.productId;
    }
    get shouldUsePlasticModel() {
        const isCollar = this.productType === ProductType.DOG_COLLAR ||
            this.productType === ProductType.CAT_COLLAR;
        return (isCollar &&
            this._libState.designManager.productManager.buckleManager.material ===
                'PLASTIC');
    }
    get shouldUseBreakawayModel() {
        const isCatCollar = this.productType === ProductType.CAT_COLLAR;
        return (isCatCollar &&
            this._libState.designManager.productManager.buckleManager.material ===
                'BREAKAWAY');
    }
    get activeVariant() {
        return this.shouldUseBreakawayModel
            ? 'BREAKAWAY'
            : this.shouldUsePlasticModel
                ? 'PLASTIC'
                : 'DEFAULT';
    }
    get buckleMeshes() {
        return this._meshBuckets[this.activeVariant].buckleMeshes;
    }
    get webMeshes() {
        return this._meshBuckets[this.activeVariant].webMeshes;
    }
    get stitchMeshes() {
        return this._meshBuckets[this.activeVariant].stitchMeshes;
    }
    // --- Web Mesh Getters ---
    get webMesh() {
        return this.webMeshes.get('Web');
    }
    get webTextMesh() {
        return this.webMeshes.get('Web_Text');
    }
    get leashMesh() {
        return this.webMeshes.get('Leash');
    }
    get base1Mesh() {
        return this.webMeshes.get('base1');
    }
    get base1PartMesh() {
        return this.webMeshes.get('base1Part');
    }
    get beltsMesh() {
        return this.webMeshes.get('belts');
    }
    get bottomMesh() {
        return this.webMeshes.get('bottom');
    }
    get base2Mesh() {
        return this.webMeshes.get('base2');
    }
    get martingleMesh() {
        return this.webMeshes.get('Martingle');
    }
    get baseMesh() {
        return this.webMeshes.get('Base');
    }
    // --- Buckle Mesh Getters ---
    get buckleMesh() {
        return this.buckleMeshes.get('Buckle');
    }
    get dRingMesh() {
        return this.buckleMeshes.get('D_Ring');
    }
    get triGlideMesh() {
        return this.buckleMeshes.get('Tri_Glide');
    }
    get planeMesh() {
        return this.buckleMeshes.get('Plane');
    }
    get catBuckleMesh() {
        if (this._libState.designManager.productManager.buckleManager.material ===
            'BREAKAWAY') {
            return this.buckleMeshes.get('Cat_Buckle');
        }
        else {
            return this.buckleMeshes.get('Buckle');
        }
    }
    get glassMesh() {
        return this.buckleMeshes.get('Glass');
    }
    get glassSmallMesh() {
        return this.buckleMeshes.get('glass');
    }
    get hookMesh() {
        return this.buckleMeshes.get('Hook');
    }
    get dLinkMesh() {
        return this.buckleMeshes.get('dLink');
    }
    get aLinkMesh() {
        return this.buckleMeshes.get('aLink');
    }
    get buckle1Mesh() {
        return this.buckleMeshes.get('buckle1');
    }
    get buckle2Mesh() {
        return this.buckleMeshes.get('buckle2');
    }
    get triGlide1Mesh() {
        return this.buckleMeshes.get('triGlide1');
    }
    get triGlide2Mesh() {
        return this.buckleMeshes.get('triGlide2');
    }
    get triGlide1UpperMesh() {
        return this.buckleMeshes.get('Tri_Glide1');
    }
    get triGlide2UpperMesh() {
        return this.buckleMeshes.get('Tri_Glide2');
    }
    // --- Stitch Mesh Getters ---
    get stichesMesh() {
        return (this.stitchMeshes.get('Stiches') ?? this.stitchMeshes.get('Stitches'));
    }
    get stitchesMesh() {
        return (this.stitchMeshes.get('Stitches') ?? this.stitchMeshes.get('Stiches'));
    }
    get fitModelMesh() {
        switch (this.productType) {
            case ProductType.DOG_COLLAR:
            case ProductType.CAT_COLLAR:
                return this.webMesh;
            case ProductType.MARTINGALE:
                return this.webMesh;
            case ProductType.LEASH:
                return this.leashMesh;
            case ProductType.BANDANA:
                return this.baseMesh;
            case ProductType.HARNESS:
                return this.beltsMesh;
            default:
                return this.webMesh;
        }
    }
    getMeshGroup(key) {
        return this.getGroupByKey(key) ?? undefined;
    }
    getVisibleMeshCenter(key, target = new THREE.Vector3()) {
        const variant = this.getVariantByKey(key);
        if (!variant) {
            return null;
        }
        const center = this._visibleStates[variant].center;
        return center ? target.copy(center) : null;
    }
    calculateYOffset(mesh = this.fitModelMesh) {
        if (!mesh) {
            return 0;
        }
        mesh.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(mesh);
        if (bounds.isEmpty()) {
            return 0;
        }
        const center = new THREE.Vector3();
        bounds.getCenter(center);
        return -center.y;
    }
    setCollarMeshWithSizeGuide(mesh) {
        this._collarMeshWithSizeGuide = mesh;
    }
    setMeshGroup(key, group, variant = 'DEFAULT') {
        this._variantGroups[variant] = { group, key };
        this.parseMeshGroup(key, group, variant);
    }
    getGroupByKey(key) {
        const defaultGroup = this._variantGroups.DEFAULT;
        if (defaultGroup.key === key && defaultGroup.group) {
            return defaultGroup.group;
        }
        const plasticGroup = this._variantGroups.PLASTIC;
        if (plasticGroup.key === key && plasticGroup.group) {
            return plasticGroup.group;
        }
        return null;
    }
    getVariantByKey(key) {
        const defaultGroup = this._variantGroups.DEFAULT;
        if (defaultGroup.key === key && defaultGroup.group) {
            return 'DEFAULT';
        }
        const plasticGroup = this._variantGroups.PLASTIC;
        if (plasticGroup.key === key && plasticGroup.group) {
            return 'PLASTIC';
        }
        const breakawayGroup = this._variantGroups.BREAKAWAY;
        if (breakawayGroup.key === key && breakawayGroup.group) {
            return 'BREAKAWAY';
        }
        return null;
    }
    parseMeshGroup(key, group, variant) {
        const visibleNames = new Set(visibleMeshNamesByProductType[this.productType]);
        const bucket = createEmptyBuckets();
        const visibleBounds = new THREE.Box3().makeEmpty();
        const meshBounds = new THREE.Box3();
        group.updateMatrixWorld(true);
        const byName = new Map();
        group.traverse((node) => {
            if (!byName.has(node.name))
                byName.set(node.name, node);
        });
        for (const meshName of allMeshNames) {
            const child = byName.get(meshName);
            if (!(child instanceof THREE.Mesh))
                continue;
            const mesh = child;
            bucket.allMeshes.set(meshName, mesh);
            const bucketName = getBucketName(meshName);
            if (bucketName) {
                bucket[bucketName].set(meshName, mesh);
            }
            if (!visibleNames.has(meshName))
                continue;
            const geometry = mesh.geometry;
            if (!geometry.boundingBox) {
                geometry.computeBoundingBox();
            }
            if (!geometry.boundingBox)
                continue;
            meshBounds.copy(geometry.boundingBox).applyMatrix4(mesh.matrixWorld);
            visibleBounds.union(meshBounds);
        }
        this._meshBuckets[variant] = bucket;
        if (visibleBounds.isEmpty()) {
            this._visibleStates[variant] = { center: null, key };
            return;
        }
        // Bounding box center for rotation axes.
        const center = new THREE.Vector3();
        visibleBounds.getCenter(center);
        this._visibleStates[variant] = { center: center.clone(), key };
        // Use model size to keep clipping stable across product scales.
        const boundsSize = new THREE.Vector3();
        visibleBounds.getSize(boundsSize);
        const modelRadius = boundsSize.length() * 0.5;
        const dynamicNear = THREE.MathUtils.clamp(modelRadius * 0.1, 0.1, 100);
        const dynamicFar = THREE.MathUtils.clamp(modelRadius * 30, 500, 10000);
        // In dual-variant products (plastic/metal), only the active variant should
        // set camera values; otherwise the second parsed variant can overwrite them.
        if (variant === this.activeVariant) {
            this._libState.design3DManager.cameraManager.setTarget(center);
            this._libState.design3DManager.cameraManager.setNear(dynamicNear);
            this._libState.design3DManager.cameraManager.setFar(Math.max(dynamicFar, dynamicNear + 1));
        }
    }
    reset() {
        this._variantGroups = {
            BREAKAWAY: { group: null, key: null },
            DEFAULT: { group: null, key: null },
            PLASTIC: { group: null, key: null },
        };
        this._meshBuckets = {
            BREAKAWAY: createEmptyBuckets(),
            DEFAULT: createEmptyBuckets(),
            PLASTIC: createEmptyBuckets(),
        };
        this._visibleStates = {
            BREAKAWAY: { center: null, key: null },
            DEFAULT: { center: null, key: null },
            PLASTIC: { center: null, key: null },
        };
    }
}
