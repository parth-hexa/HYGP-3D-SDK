import { useFrame, useThree } from '@react-three/fiber';
import { observer } from 'mobx-react-lite';
import { useCallback, useEffect, useRef } from 'react';
import { Box3, Vector3 } from 'three';
import { useMainContext } from '../../../host.js';
import { Feature } from '../../../catalog.js';
import { fittedFace, keepZoom } from '../../../utils/refit.js';
export const CameraSync = observer(() => {
    const { design3DManager: { cameraManager, meshManager }, designManager: { productManager }, uiManager, } = useMainContext();
    const camera = useThree((s) => s.camera);
    const get = useThree((s) => s.get);
    const controlsRef = cameraManager.controllRef;
    const activeModelKey = productManager.activeModelKey;
    const fitModelMesh = meshManager.fitModelMesh;
    const target = cameraManager.target;
    const { x: tx, y: ty, z: tz } = target;
    const { near, far, fov, minPolarAngle, maxPolarAngle } = cameraManager;
    useEffect(() => {
        if (uiManager.isLeashSceneActive) {
            return;
        }
        camera.near = near;
        camera.far = far;
        if ('fov' in camera) {
            camera.fov = fov;
        }
        camera.updateProjectionMatrix();
        if (!controlsRef) {
            camera.lookAt(tx, ty, tz);
            return;
        }
        controlsRef.minPolarAngle = minPolarAngle;
        controlsRef.maxPolarAngle = Math.max(maxPolarAngle, minPolarAngle);
        controlsRef.setTarget(tx, ty, tz, true);
    }, [
        camera,
        controlsRef,
        tx,
        ty,
        tz,
        near,
        far,
        fov,
        minPolarAngle,
        maxPolarAngle,
        uiManager,
    ]);
    const activeFeatureRef = useRef(productManager.activeFeature);
    activeFeatureRef.current = productManager.activeFeature;
    // The last full fit: what was framed, how far away and at which canvas size.
    const fitRef = useRef(null);
    const fitModel = useCallback(async () => {
        if (uiManager.isLeashSceneActive)
            return;
        if (!controlsRef || !activeModelKey || !fitModelMesh)
            return;
        controlsRef.minDistance = 0;
        const box = new Box3().setFromObject(fitModelMesh);
        await controlsRef.fitToBox(box, false);
        const face = fittedFace(box.getSize(new Vector3()), controlsRef.azimuthAngle, controlsRef.polarAngle);
        const { width, height } = get().size;
        // fitToBox clamps to the previous maxDistance, so keep the unclamped value.
        fitRef.current =
            'fov' in controlsRef.camera
                ? {
                    face,
                    distance: Math.max(1, controlsRef.getDistanceToFitBox(...face)),
                    width,
                    height,
                }
                : null;
        const fittedDistance = Math.max(1, controlsRef.distance);
        controlsRef.minDistance = fittedDistance * 0.8;
        controlsRef.maxDistance = controlsRef.minDistance * 4;
        if (activeFeatureRef.current !== Feature.BUCKLE &&
            activeFeatureRef.current !== Feature.HARDWARE) {
            return;
        }
        controlsRef.cancel();
        const angle = controlsRef.azimuthAngle;
        controlsRef.azimuthAngle = Math.atan2(Math.sin(angle), Math.cos(angle));
        void controlsRef.rotateTo(0, Math.PI / 2, true);
        void controlsRef.dollyTo(0.2, true);
    }, [controlsRef, activeModelKey, fitModelMesh, uiManager, get]);
    useEffect(() => {
        fitRef.current = null;
        void fitModel();
    }, [fitModel]);
    // A resize keeps rotation and zoom level and only moves the camera in or out.
    // Priority -1.5 runs before the controls update (-1), so it lands this frame.
    useFrame(({ size }) => {
        const fit = fitRef.current;
        if (!fit || !controlsRef || uiManager.isLeashSceneActive)
            return;
        if (size.width === fit.width && size.height === fit.height)
            return;
        const distance = Math.max(1, controlsRef.getDistanceToFitBox(...fit.face));
        const next = keepZoom(controlsRef.distance, fit.distance, distance);
        controlsRef.minDistance = distance * 0.8;
        controlsRef.maxDistance = controlsRef.minDistance * 4;
        void controlsRef.dollyTo(next, false);
        fitRef.current = {
            face: fit.face,
            distance,
            width: size.width,
            height: size.height,
        };
    }, -1.5);
    return null;
});
