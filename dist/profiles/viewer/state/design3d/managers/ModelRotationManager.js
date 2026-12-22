import { reaction } from 'mobx';
import * as THREE from 'three';
import { Feature, ProductType } from '../../../catalog.js';
/**
 * camera-controls `ACTION.NONE`. Used to switch off the user-driven orbit
 * (left mouse / one-finger drag) while keeping wheel and pinch zoom.
 */
const CAMERA_CONTROLS_ACTION_NONE = 0;
/**
 * Deepest camera-equivalent viewing angle the user may reach, measured as a
 * camera polar angle from +Y. PI / 1.5 (120 degrees) lets the user look up at
 * the underside of the harness.
 */
const MAX_EFFECTIVE_POLAR_ANGLE = Math.PI / 1.5;
/** Same ratio camera-controls uses: a drag the height of the canvas = 2PI. */
const ROTATE_SPEED = Math.PI * 2;
/** About 42 ms of smoothing for pointer-driven rotation. */
const DRAG_DAMPING = 24;
const END_USER_DRAG_DAMPING = 12;
/** Used for the post-release pitch reset and for page-transition resets. */
const RESET_DAMPING = 6;
const SETTLE_EPSILON = 1e-4;
const TWO_PI = Math.PI * 2;
const PITCH_RESET_FEATURES = new Set([
    Feature.SIZE,
    Feature.SUMMARY,
]);
const WORLD_UP = new THREE.Vector3(0, 1, 0);
/**
 * Rotates the harness model itself, instead of orbiting the camera.
 *
 * Coordinate system
 * -----------------
 * camera-controls places the camera at polar angle `phi` (from +Y) and
 * azimuth `theta` (around +Y) about the target. The harness pivot sits on that
 * same target (the visible-mesh centre MeshManager hands to the camera).
 *
 * - Yaw rotates the model about world +Y. A drag to the right turns the
 *   model's front to the right, which is what a camera orbit (azimuth
 *   decreasing) shows for the same drag.
 * - Pitch rotates the model about the camera's horizontal right axis. A
 *   positive pitch tilts the top of the model toward the camera, which looks
 *   the same as the camera rising, so the camera-equivalent polar angle is
 *   `effectivePolar = cameraPolar - pitch`.
 *
 * The final orientation is `pitch * yaw`, so the yaw is always about the
 * model's own upright axis and the pitch is always a tilt toward or away from
 * the viewer, whatever azimuth the camera presets use.
 *
 * Limits come from `minPolar <= cameraPolar - pitch <= MAX_EFFECTIVE_POLAR_ANGLE`.
 *
 * Orientation states
 * ------------------
 * - Page default orientation: owned by CameraManager's page presets
 *   (absolute `rotateTo` calls). The model itself is upright (identity) for
 *   every page, so this manager never stores a per-page model orientation.
 * - User rotation offset: `targetYaw` / `targetPitch`, set only by drags and
 *   cleared back to 0 on every page change.
 * - Rendered orientation: `yaw` / `pitch`, which ease toward the offset and
 *   are what the pivot shows.
 */
export class ModelRotationManager {
    constructor(stateManager) {
        this.pivot = null;
        this.content = null;
        this.pivotCenter = new THREE.Vector3();
        this.hasPivotCenter = false;
        this.yaw = 0;
        this.pitch = 0;
        this.targetYaw = 0;
        this.targetPitch = 0;
        this.pitchMin = -Infinity;
        this.pitchMax = Infinity;
        this.isDragging = false;
        this.isResettingPitch = false;
        this.isResettingYaw = false;
        this.dragPointerId = null;
        this.activePointers = new Set();
        this.lastPointerX = 0;
        this.lastPointerY = 0;
        this.dragElementHeight = 1;
        this.releaseDrag = null;
        this.appliedYaw = NaN;
        this.centerScratch = new THREE.Vector3();
        this.pitchAxis = new THREE.Vector3(1, 0, 0);
        this.yawQuaternion = new THREE.Quaternion();
        this.pitchQuaternion = new THREE.Quaternion();
        this.cameraOffset = new THREE.Vector3();
        this.lastAppliedQuaternion = new THREE.Quaternion();
        this.lastAppliedPosition = new THREE.Vector3();
        this._orientationVersion = 0;
        this.stateManager = stateManager;
        // Every page change discards the user's offset and eases the model back
        // to upright, so each page shows only its own predefined camera preset.
        reaction(() => this.stateManager.designManager.productManager.activeFeature, () => {
            if (this.stateManager.designManager.productManager.productId !==
                ProductType.HARNESS) {
                return;
            }
            this.endDrag(false);
            this.beginFullReset();
        });
    }
    /**
     * Increases whenever the rendered pivot transform changes. Lets per-frame
     * consumers (e.g. contact shadows) skip work while the model is still.
     */
    get dragActive() {
        return this.isDragging;
    }
    get orientation() {
        return this.pivot?.quaternion;
    }
    get orientationVersion() {
        return this._orientationVersion;
    }
    /** Model-based rotation is used only by the Harness configurator. */
    get isEnabled() {
        return (this.stateManager.designManager.productManager.productId ===
            ProductType.HARNESS && !this.stateManager.uiManager.isLeashSceneActive);
    }
    get isPitchResetPage() {
        const productManager = this.stateManager.designManager.productManager;
        const activeFeature = productManager.activeFeature;
        return (productManager.productId === ProductType.HARNESS &&
            (this.stateManager.design3DManager.viewerOptions?.endUserHarnessPreview ||
                (activeFeature !== null && PITCH_RESET_FEATURES.has(activeFeature))));
    }
    get cameraManager() {
        return this.stateManager.design3DManager.cameraManager;
    }
    /**
     * Register the parent group to rotate (`pivot`) and its single child that
     * holds the whole harness assembly (`content`).
     */
    attachModel(pivot, content) {
        this.pivot = pivot;
        this.content = content;
        this.hasPivotCenter = false;
        this.applyOrientation();
        this._orientationVersion++;
    }
    /** Called when the harness unmounts, so a later harness starts upright. */
    detachModel() {
        this.pivot = null;
        this.content = null;
        this.hasPivotCenter = false;
        this.resetRotation();
    }
    resetRotation() {
        this.endDrag(false);
        this.activePointers.clear();
        this.yaw = 0;
        this.pitch = 0;
        this.targetYaw = 0;
        this.targetPitch = 0;
        this.isResettingPitch = false;
        this.isResettingYaw = false;
    }
    /**
     * Switches the camera's drag-to-orbit off and routes left-button and
     * one-finger drags to the model. Wheel, middle-button and pinch zoom stay
     * with camera-controls. Returns a cleanup that restores the camera input.
     */
    bindInput(domElement, controls, { onDragStart } = {}) {
        const previousLeft = controls.mouseButtons.left;
        const previousOne = controls.touches.one;
        controls.mouseButtons.left = CAMERA_CONTROLS_ACTION_NONE;
        controls.touches.one = CAMERA_CONTROLS_ACTION_NONE;
        const onPointerDown = (event) => {
            if (!this.isEnabled || this.cameraManager.isTakingScreenshot)
                return;
            this.activePointers.add(event.pointerId);
            // A second finger means pinch-zoom: hand the gesture to camera-controls.
            if (this.activePointers.size > 1) {
                if (this.isDragging)
                    this.endDrag(true);
                return;
            }
            if (event.pointerType === 'mouse' && event.button !== 0)
                return;
            this.startDrag(event, domElement);
            onDragStart?.();
        };
        const onPointerMove = (event) => {
            if (!this.isDragging || event.pointerId !== this.dragPointerId)
                return;
            const deltaX = event.clientX - this.lastPointerX;
            const deltaY = event.clientY - this.lastPointerY;
            this.lastPointerX = event.clientX;
            this.lastPointerY = event.clientY;
            this.targetYaw += (ROTATE_SPEED * deltaX) / this.dragElementHeight;
            this.targetPitch = THREE.MathUtils.clamp(this.targetPitch + (ROTATE_SPEED * deltaY) / this.dragElementHeight, this.pitchMin, this.pitchMax);
        };
        const onPointerEnd = (event) => {
            this.activePointers.delete(event.pointerId);
            if (this.isDragging && event.pointerId === this.dragPointerId) {
                this.endDrag(true);
            }
        };
        domElement.addEventListener('pointerdown', onPointerDown);
        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerEnd);
        window.addEventListener('pointercancel', onPointerEnd);
        return () => {
            domElement.removeEventListener('pointerdown', onPointerDown);
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', onPointerEnd);
            window.removeEventListener('pointercancel', onPointerEnd);
            this.endDrag(false);
            this.activePointers.clear();
            controls.mouseButtons.left = previousLeft;
            controls.touches.one = previousOne;
        };
    }
    startDrag(event, domElement) {
        this.isDragging = true;
        this.dragPointerId = event.pointerId;
        this.lastPointerX = event.clientX;
        this.lastPointerY = event.clientY;
        this.dragElementHeight = Math.max(1, domElement.clientHeight);
        // Interrupt a running reset right where it is.
        if (this.isResettingPitch) {
            this.isResettingPitch = false;
            this.targetPitch = this.pitch;
        }
        if (this.isResettingYaw) {
            this.isResettingYaw = false;
            this.targetYaw = this.yaw;
        }
        try {
            domElement.setPointerCapture(event.pointerId);
            const pointerId = event.pointerId;
            this.releaseDrag = () => {
                if (domElement.hasPointerCapture(pointerId)) {
                    domElement.releasePointerCapture(pointerId);
                }
            };
        }
        catch {
            this.releaseDrag = null;
        }
        this.cameraManager.setIsUserControlling(true);
    }
    endDrag(allowPitchReset) {
        if (!this.isDragging)
            return;
        this.isDragging = false;
        this.dragPointerId = null;
        this.releaseDrag?.();
        this.releaseDrag = null;
        this.cameraManager.setIsUserControlling(false);
        if (allowPitchReset && this.isPitchResetPage) {
            this.beginPitchReset();
        }
    }
    /** Eases pitch back to the page default; yaw is left untouched. */
    beginPitchReset() {
        this.targetPitch = 0;
        this.isResettingPitch = Math.abs(this.pitch) > SETTLE_EPSILON;
        if (!this.isResettingPitch)
            this.pitch = 0;
    }
    /**
     * Page transition: ease yaw and pitch back to 0, so the destination page
     * shows exactly its preset. Yaw takes the shortest way round.
     */
    beginFullReset() {
        const wrap = Math.round(this.yaw / TWO_PI) * TWO_PI;
        this.yaw -= wrap;
        this.targetYaw = 0;
        this.isResettingYaw = Math.abs(this.yaw) > SETTLE_EPSILON;
        if (!this.isResettingYaw)
            this.yaw = 0;
        this.beginPitchReset();
    }
    /** Per-frame update; call from useFrame. */
    update(delta, camera, controls) {
        if (!this.pivot || !this.content)
            return;
        this.syncPivotCenter();
        // Screenshots (cart / favourites preview) keep the canonical orientation
        // the camera-based flow produced before.
        if (this.cameraManager.isTakingScreenshot) {
            this.pivot.quaternion.identity();
            this.trackTransformChange();
            return;
        }
        if (this.appliedYaw === this.yaw && this.yaw === this.targetYaw && this.pitch === 0 && this.targetPitch === 0 &&
            !this.isResettingYaw && !this.isResettingPitch &&
            this.pivot.quaternion.equals(this.yawQuaternion)) {
            this.trackTransformChange();
            return;
        }
        this.updatePitchLimits(camera, controls);
        this.targetPitch = THREE.MathUtils.clamp(this.targetPitch, this.pitchMin, this.pitchMax);
        const step = Math.min(delta, 0.1);
        const dragDamping = this.stateManager.design3DManager.viewerOptions?.endUserHarnessPreview
            ? END_USER_DRAG_DAMPING
            : DRAG_DAMPING;
        this.yaw = THREE.MathUtils.damp(this.yaw, this.targetYaw, this.isResettingYaw ? RESET_DAMPING : dragDamping, step);
        this.pitch = THREE.MathUtils.damp(this.pitch, this.targetPitch, this.isResettingPitch ? RESET_DAMPING : dragDamping, step);
        if (Math.abs(this.targetYaw - this.yaw) < SETTLE_EPSILON) {
            this.yaw = this.targetYaw;
            if (this.isResettingYaw && this.targetYaw === 0) {
                this.isResettingYaw = false;
            }
        }
        if (Math.abs(this.targetPitch - this.pitch) < SETTLE_EPSILON) {
            this.pitch = this.targetPitch;
            if (this.isResettingPitch && this.targetPitch === 0) {
                this.isResettingPitch = false;
            }
        }
        // Keep yaw bounded without a visible jump.
        if (Math.abs(this.yaw) > TWO_PI && Math.abs(this.targetYaw) > TWO_PI) {
            const wrap = Math.trunc(this.yaw / TWO_PI) * TWO_PI;
            this.yaw -= wrap;
            this.targetYaw -= wrap;
        }
        // The camera has no roll, so its right vector is horizontal.
        this.pitchAxis.setFromMatrixColumn(camera.matrixWorld, 0);
        this.pitchAxis.y = 0;
        if (this.pitchAxis.lengthSq() < 1e-8) {
            this.pitchAxis.set(1, 0, 0);
        }
        else {
            this.pitchAxis.normalize();
        }
        this.applyOrientation();
        this.trackTransformChange();
    }
    trackTransformChange() {
        if (!this.pivot)
            return;
        if (this.pivot.quaternion.equals(this.lastAppliedQuaternion) &&
            this.pivot.position.equals(this.lastAppliedPosition)) {
            return;
        }
        this.lastAppliedQuaternion.copy(this.pivot.quaternion);
        this.lastAppliedPosition.copy(this.pivot.position);
        this._orientationVersion++;
    }
    applyOrientation() {
        if (!this.pivot)
            return;
        this.appliedYaw = this.yaw;
        this.yawQuaternion.setFromAxisAngle(WORLD_UP, this.yaw);
        this.pitchQuaternion.setFromAxisAngle(this.pitchAxis, this.pitch);
        this.pivot.quaternion.multiplyQuaternions(this.pitchQuaternion, this.yawQuaternion);
    }
    /**
     * Places the pivot on the same visible-mesh centre MeshManager gives the
     * camera as its target, and offsets the content by the opposite amount, so
     * the unrotated model renders exactly where it did before.
     */
    syncPivotCenter() {
        const modelKey = this.stateManager.designManager.productManager.activeModelKey;
        if (!modelKey || !this.pivot || !this.content)
            return;
        const center = this.stateManager.design3DManager.meshManager.getVisibleMeshCenter(modelKey, this.centerScratch);
        if (!center)
            return;
        if (this.hasPivotCenter &&
            center.distanceToSquared(this.pivotCenter) < 1e-8) {
            return;
        }
        this.pivotCenter.copy(center);
        this.pivot.position.copy(center);
        this.content.position.copy(center).negate();
        this.hasPivotCenter = true;
    }
    updatePitchLimits(camera, controls) {
        let cameraPolar;
        if (controls) {
            cameraPolar = controls.polarAngle;
        }
        else {
            this.cameraOffset.copy(camera.position).sub(this.pivotCenter);
            const length = this.cameraOffset.length();
            cameraPolar =
                length > 0
                    ? Math.acos(THREE.MathUtils.clamp(this.cameraOffset.y / length, -1, 1))
                    : Math.PI / 2;
        }
        const minPolar = controls ? controls.minPolarAngle : 0;
        // The page default (pitch 0) must always be reachable.
        this.pitchMin = Math.min(0, cameraPolar - MAX_EFFECTIVE_POLAR_ANGLE);
        this.pitchMax = Math.max(0, cameraPolar - minPolar);
    }
}
