import { makeAutoObservable, reaction } from 'mobx';
import * as THREE from 'three';
import { Feature, ProductType } from '../../../catalog.js';
export class CameraManager {
    constructor(stateManager) {
        this._target = new THREE.Vector3(0, 0, 0);
        this._fov = 26;
        this._near = 100;
        this._far = 2000;
        this._minPolarAngle = CameraManager.DEFAULT_MIN_POLAR_ANGLE;
        this._maxPolarAngle = CameraManager.DEFAULT_MAX_POLAR_ANGLE;
        this._isAutoRotate = false;
        this._autoRotateSpeed = 0.5;
        this._isUserControlling = false;
        this._controllRef = null;
        this._isTakingScreenshot = false;
        this._rotationDirection = 1;
        this.stateManager = stateManager;
        makeAutoObservable(this);
        this.setupReactions();
    }
    setupReactions() {
        reaction(() => this.reactionState, (current, previous) => {
            const { controlsRef } = current;
            if (!controlsRef)
                return;
            if (!this.shouldRunReaction(current, previous))
                return;
            this.handleCameraUpdate(current, controlsRef);
        });
    }
    get reactionState() {
        const productManager = this.stateManager.designManager.productManager;
        return {
            activeFeature: productManager.activeFeature,
            controlsRef: this.controllRef,
            modelKey: productManager.activeModelKey,
            productId: productManager.productId,
        };
    }
    shouldRunReaction(current, previous) {
        if (this.stateManager.uiManager.isLeashSceneActive) {
            return false;
        }
        const controlsReady = !previous?.controlsRef && current.controlsRef !== null;
        const featureChanged = current.activeFeature !== previous?.activeFeature;
        const productChanged = current.productId !== previous?.productId;
        return controlsReady || featureChanged || productChanged;
    }
    handleCameraUpdate(state, controlsRef) {
        const meshManager = this.stateManager.design3DManager.meshManager;
        this.updatePolarAnglesForProduct(state.productId);
        if (state.activeFeature !== Feature.SIZE) {
            this._isUserControlling = true;
        }
        switch (state.activeFeature) {
            case Feature.SIZE:
                if (this.stateManager.designManager.productManager.productId ===
                    ProductType.DOG_COLLAR ||
                    this.stateManager.designManager.productManager.productId ===
                        ProductType.CAT_COLLAR) {
                    // The top-down size guide move is opt-in (Viewer sizeGuide).
                    if (this.stateManager.design3DManager.viewerOptions.sizeGuide) {
                        this.focusSizeDogCollar(controlsRef);
                    }
                    else {
                        this.focusSize(meshManager, controlsRef, state.modelKey);
                    }
                }
                else {
                    this.focusSize(meshManager, controlsRef, state.modelKey);
                }
                break;
            case Feature.DESIGN:
                this._isUserControlling = false;
                this.stateManager.design3DManager.setShow3DSizeGuide(false);
                this.focusSize(meshManager, controlsRef, state.modelKey);
                break;
            case Feature.BUCKLE:
                this.stateManager.design3DManager.setShow3DSizeGuide(false);
                this.focusBuckle(meshManager, controlsRef, Feature.BUCKLE);
                break;
            case Feature.ENGRAVING:
                this.stateManager.design3DManager.setShow3DSizeGuide(false);
                this.focusBuckle(meshManager, controlsRef, Feature.ENGRAVING);
                break;
            case Feature.COLLAR_TEXT:
                this.stateManager.design3DManager.setShow3DSizeGuide(false);
                this.focusCollarText(meshManager, controlsRef);
                if (state.modelKey) {
                    const center = meshManager.getVisibleMeshCenter(state.modelKey);
                    if (center) {
                        this.setTarget(center);
                        controlsRef.setTarget(center.x, center.y, center.z, true);
                    }
                }
                break;
            case Feature.LEASH_TEXT:
                this.stateManager.design3DManager.setShow3DSizeGuide(false);
                this.focusLeashText(meshManager, controlsRef);
                break;
            case Feature.HARDWARE:
                this.stateManager.design3DManager.setShow3DSizeGuide(false);
                this.focusHardware(meshManager, controlsRef);
                break;
            case Feature.SUMMARY:
                this.stateManager.design3DManager.setShow3DSizeGuide(false);
                this.animateFetch(meshManager, state.modelKey, controlsRef);
                // if (state.modelKey) {
                //   const center = meshManager.getVisibleMeshCenter(state.modelKey);
                //   if (center) {
                //     this.setTarget(center);
                //     controlsRef.setTarget(center.x, center.y, center.z, true);
                //   }
                // }
                break;
            default:
                this.stateManager.design3DManager.setShow3DSizeGuide(false);
                this.focusModel(meshManager, state.modelKey, controlsRef);
                break;
        }
    }
    focusBuckle(meshManager, controlsRef, type) {
        const mesh = meshManager.buckleMesh;
        if (!mesh)
            return;
        controlsRef.cancel();
        controlsRef.azimuthAngle = this.normalizeAngle(controlsRef.azimuthAngle);
        void controlsRef.rotateTo(0, type === Feature.BUCKLE ? Math.PI / 2 : Math.PI / 2.1, true);
        void controlsRef.dollyTo(0.2, true);
    }
    focusCollarText(meshManager, controlsRef) {
        const mesh = meshManager.webTextMesh;
        if (!mesh)
            return;
        controlsRef.cancel();
        controlsRef.azimuthAngle = this.normalizeAngle(controlsRef.azimuthAngle);
        void controlsRef.fitToBox(mesh, true, {
            paddingBottom: 10,
            paddingLeft: 10,
            paddingRight: 10,
            paddingTop: 10,
        });
        void controlsRef.rotateTo(Math.PI / 2, Math.PI / 2, true);
    }
    async focusLeashText(meshManager, controlsRef) {
        const mesh = meshManager.webTextMesh;
        if (!mesh)
            return;
        controlsRef.cancel();
        controlsRef.azimuthAngle = this.normalizeAngle(controlsRef.azimuthAngle);
        const currantCameraData = controlsRef.toJSON();
        await controlsRef.rotateTo(Math.PI / 2, -Math.PI, false);
        await controlsRef.fitToBox(mesh, false, {
            paddingBottom: 20,
            paddingLeft: 20,
            paddingRight: 20,
            paddingTop: 20,
        });
        const updatedCameraData = controlsRef.toJSON();
        controlsRef.fromJSON(currantCameraData, false);
        controlsRef.fromJSON(updatedCameraData, true);
        this._isUserControlling = false;
    }
    async focusHardware(meshManager, controlsRef) {
        if (this.stateManager.designManager.productManager.productId ===
            ProductType.CAT_COLLAR) {
            const mesh = meshManager.catBuckleMesh;
            if (!mesh)
                return;
            controlsRef.cancel();
            controlsRef.azimuthAngle = this.normalizeAngle(controlsRef.azimuthAngle);
            void controlsRef.rotateTo(0, Math.PI / 2, true);
            void controlsRef.dollyTo(0.2, true);
        }
        if (this.stateManager.designManager.productManager.productId ===
            ProductType.MARTINGALE) {
            const mesh = meshManager.dRingMesh;
            if (!mesh)
                return;
            controlsRef.cancel();
            controlsRef.azimuthAngle = this.normalizeAngle(controlsRef.azimuthAngle);
            void controlsRef.rotateTo(0, Math.PI / 2, true);
            void controlsRef.dollyTo(0.2, true);
        }
        const mesh = meshManager.hookMesh;
        if (!mesh)
            return;
        this._isUserControlling = true;
        controlsRef.cancel();
        controlsRef.azimuthAngle = this.normalizeAngle(controlsRef.azimuthAngle);
        const currantCameraData = controlsRef.toJSON();
        await controlsRef.rotateTo(Math.PI / 2, -Math.PI, false);
        await controlsRef.fitToBox(mesh, false, {
            paddingBottom: 20,
            paddingLeft: 20,
            paddingRight: 20,
            paddingTop: 20,
        });
        const updatedCameraData = controlsRef.toJSON();
        controlsRef.fromJSON(currantCameraData, false);
        controlsRef.fromJSON(updatedCameraData, true);
        this._isUserControlling = false;
    }
    focusSize(meshManager, controlsRef, key) {
        if (!key)
            return;
        const mesh = this.stateManager.design3DManager.meshManager.fitModelMesh;
        if (!mesh)
            return;
        controlsRef.cancel();
        controlsRef.azimuthAngle = this.normalizeAngle(controlsRef.azimuthAngle);
        controlsRef.rotateTo(0, Math.PI / 2, true);
        this.fitWithPadding(controlsRef, mesh, 40);
        controlsRef.rotateTo(0, Math.PI / 2.15, true);
    }
    async focusSizeDogCollar(controlsRef) {
        if (!this.stateManager.design3DManager.viewerOptions.sizeGuide)
            return;
        const object3D = this.stateManager.design3DManager.meshManager.collarMeshWithSizeGuide;
        if (!object3D || object3D.children.length === 0)
            return;
        const box = new THREE.Box3().setFromObject(object3D);
        const size = new THREE.Vector3();
        box.getSize(size);
        if (size.length() === 0) {
            return;
        }
        this.stateManager.design3DManager.setShow3DSizeGuide(false);
        controlsRef.cancel();
        controlsRef.azimuthAngle = this.normalizeAngle(controlsRef.azimuthAngle);
        const initJson = controlsRef.toJSON();
        this.fitWithPadding(controlsRef, object3D, 40);
        await controlsRef.rotateTo(0, Math.PI / 2, false);
        if (this.stateManager.designManager.productManager.activeFeature !==
            Feature.SIZE)
            return;
        await controlsRef.rotatePolarTo(0, false);
        await controlsRef.fitToBox(object3D, false, {
            cover: false,
            paddingBottom: 0,
            paddingLeft: 0,
            paddingRight: 0,
            paddingTop: 0,
        });
        const finalJson = controlsRef.toJSON();
        controlsRef.fromJSON(initJson, false);
        controlsRef.fromJSON(finalJson, true);
        this.stateManager.design3DManager.setShow3DSizeGuide(true);
    }
    focusModel(meshManager, modelKey, controlsRef) {
        if (!modelKey)
            return;
        const modelGroup = meshManager.fitModelMesh;
        if (!modelGroup)
            return;
        void controlsRef.fitToBox(modelGroup, true);
    }
    async animateFetch(meshManager, modelKey, controlsRef) {
        if (!modelKey)
            return;
        const modelGroup = meshManager.fitModelMesh;
        if (!modelGroup)
            return;
        controlsRef.cancel();
        const currantCameraData = controlsRef.toJSON();
        controlsRef.azimuthAngle = this.normalizeAngle(controlsRef.azimuthAngle);
        await controlsRef.fitToBox(modelGroup, false, {
            cover: false,
            paddingBottom: 10,
            paddingLeft: 10,
            paddingRight: 10,
            paddingTop: 10,
        });
        await controlsRef.rotateTo(0, Math.PI / 2, false);
        const updatedCameraData = controlsRef.toJSON();
        controlsRef.fromJSON(currantCameraData, false);
        controlsRef.fromJSON(updatedCameraData, true);
        await controlsRef.rotateTo(4 * Math.PI, Math.PI / 2, true);
    }
    normalizeAngle(angle) {
        return Math.atan2(Math.sin(angle), Math.cos(angle));
    }
    fitWithPadding(controlsRef, mesh, padding) {
        void controlsRef.fitToBox(mesh, true, {
            paddingBottom: padding,
            paddingLeft: padding,
            paddingRight: padding,
            paddingTop: padding,
        });
    }
    updatePolarAnglesForProduct(productId) {
        if (productId === ProductType.LEASH) {
            this._minPolarAngle = CameraManager.LEASH_MIN_POLAR_ANGLE;
            this._maxPolarAngle = CameraManager.DEFAULT_MAX_POLAR_ANGLE;
            return;
        }
        if (productId === ProductType.DOG_COLLAR ||
            productId === ProductType.CAT_COLLAR) {
            this._minPolarAngle = CameraManager.COLLAR_WITH_3DSIZE_MIN_POLAR_ANGLE;
            this._maxPolarAngle = CameraManager.DEFAULT_MAX_POLAR_ANGLE;
            return;
        }
        this._minPolarAngle = CameraManager.DEFAULT_MIN_POLAR_ANGLE;
        this._maxPolarAngle = CameraManager.DEFAULT_MAX_POLAR_ANGLE;
    }
    updateCameraAnimation(delta) {
        if (this._isTakingScreenshot ||
            this.stateManager.uiManager.isLeashSceneActive) {
            return;
        }
        const productManager = this.stateManager.designManager.productManager;
        const activeFeature = productManager.activeFeature;
        const activeProductId = productManager.productId;
        const controlsRef = this.controllRef;
        if (!controlsRef)
            return;
        if (activeFeature !== Feature.DESIGN)
            return;
        if (this._isUserControlling)
            return;
        if (productManager.activeModelKey) {
            const center = this.stateManager.design3DManager.meshManager.getVisibleMeshCenter(productManager.activeModelKey);
            if (center && center.distanceToSquared(this._target) > 0.0001) {
                this.setTarget(center);
                controlsRef.setTarget(center.x, center.y, center.z, false);
            }
        }
        // Auto-rotation is opt-in (Viewer introRotation). Target tracking above
        // still runs so the orbit centre follows the model.
        if (!this.stateManager.design3DManager.viewerOptions.introRotation)
            return;
        const useBackAndForthRotation = activeProductId === ProductType.BANDANA ||
            activeProductId === ProductType.HARNESS;
        if (useBackAndForthRotation) {
            const maxAzimuthAngle = Math.PI / 4;
            const minAzimuthAngle = -Math.PI / 4;
            const rotationSpeed = 0.3;
            const currentAngle = this.normalizeAngle(controlsRef.azimuthAngle);
            // Detect if user rotated past limits
            // and continue naturally from there
            if (currentAngle > maxAzimuthAngle) {
                this._rotationDirection = -1;
            }
            else if (currentAngle < minAzimuthAngle) {
                this._rotationDirection = 1;
            }
            controlsRef.azimuthAngle +=
                this._rotationDirection * rotationSpeed * delta;
        }
        else {
            controlsRef.azimuthAngle += 0.3 * delta;
            if (controlsRef.azimuthAngle > Math.PI) {
                controlsRef.azimuthAngle -= 2 * Math.PI;
            }
            else if (controlsRef.azimuthAngle < -Math.PI) {
                controlsRef.azimuthAngle += 2 * Math.PI;
            }
        }
        const targetPolarAngle = Math.PI / 2.15;
        const blend = Math.min(1, delta * 4);
        const nextPolarAngle = THREE.MathUtils.lerp(controlsRef.polarAngle, targetPolarAngle, blend);
        controlsRef.polarAngle = THREE.MathUtils.clamp(nextPolarAngle, controlsRef.minPolarAngle, controlsRef.maxPolarAngle);
    }
    get target() {
        return this._target;
    }
    get fov() {
        return this._fov;
    }
    get near() {
        return this._near;
    }
    get far() {
        return this._far;
    }
    get minPolarAngle() {
        return this._minPolarAngle;
    }
    get maxPolarAngle() {
        return this._maxPolarAngle;
    }
    get isAutoRotate() {
        return this._isAutoRotate;
    }
    get autoRotateSpeed() {
        return this._autoRotateSpeed;
    }
    get isUserControlling() {
        return this._isUserControlling;
    }
    get isTakingScreenshot() {
        return this._isTakingScreenshot;
    }
    get controllRef() {
        return this._controllRef;
    }
    get animateForTab() {
        return this.handleCameraUpdate(this.reactionState, this._controllRef);
    }
    setTarget(inTarget) {
        this._target = inTarget.clone();
    }
    setNear(inNear) {
        this._near = inNear;
    }
    setFar(inFar) {
        this._far = inFar;
    }
    setMinPolarAngle(inMinPolarAngle) {
        this._minPolarAngle = inMinPolarAngle;
    }
    setMaxPolarAngle(inMaxPolarAngle) {
        this._maxPolarAngle = inMaxPolarAngle;
    }
    setIsUserControlling(inIsUserControlling) {
        this._isUserControlling = inIsUserControlling;
    }
    setIsTakingScreenshot(value) {
        this._isTakingScreenshot = value;
    }
    setControllRef(inControllRef) {
        this._controllRef = inControllRef;
    }
    async rotateToScreenshotAngle() {
        const controlsRef = this._controllRef;
        if (!controlsRef)
            return;
        await controlsRef.rotateTo(0.2, Math.PI / 2.2, true);
    }
    reset() {
        this._target = new THREE.Vector3(0, 0, 0);
        if (this.stateManager.designManager.productManager.productId ===
            ProductType.DOG_COLLAR ||
            this.stateManager.designManager.productManager.productId ===
                ProductType.CAT_COLLAR) {
            this._minPolarAngle = CameraManager.COLLAR_WITH_3DSIZE_MIN_POLAR_ANGLE;
        }
        else {
            this._minPolarAngle = CameraManager.DEFAULT_MIN_POLAR_ANGLE;
        }
        this._maxPolarAngle = CameraManager.DEFAULT_MAX_POLAR_ANGLE;
        this._isUserControlling = false;
        this._isTakingScreenshot = false;
        this._rotationDirection = 1;
        // Don't reset _controllRef as it's set by the canvas component
    }
}
CameraManager.DEFAULT_MIN_POLAR_ANGLE = Math.PI / 2.5;
CameraManager.COLLAR_WITH_3DSIZE_MIN_POLAR_ANGLE = 0;
CameraManager.DEFAULT_MAX_POLAR_ANGLE = Math.PI / 2;
CameraManager.LEASH_MIN_POLAR_ANGLE = 0;
