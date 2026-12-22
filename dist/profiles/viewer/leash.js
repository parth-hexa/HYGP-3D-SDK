import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { OrbitControls } from './OrbitControls.js';
import { ProductViewer } from '@hygp/viewer-react';
import { CameraControls } from '@react-three/drei';
import { observer } from 'mobx-react-lite';
import { Suspense, useState } from 'react';
import { useMainContext } from './host.js';
import { MatchingLeashPreview3D } from './components/Viewer/Canvas/LoadLeash/MatchingLeashPreview3D.js';
import LoadEnvironment from './components/Viewer/Canvas/SceneEnvironment.js';
export const LeashCanvas = observer(({ setError, setIsLoading, handleReadyChange, retryNonce }) => {
    const { design3DManager } = useMainContext();
    const [controls, setControls] = useState(null);
    return (_jsxs(ProductViewer, { profile: "leash", camera: {
            far: 10000,
            fov: 26,
            near: 0.1,
            position: [0, 0, 300],
        }, onCreated: ({ gl }) => {
            design3DManager.setLeashCanvasRef(gl.domElement);
        }, shadows: true, dpr: [1, 1.5], children: [_jsx("color", { attach: "background", args: ['#f2e2da'] }), _jsxs(Suspense, { fallback: null, children: [_jsx(LoadEnvironment, {}), _jsx(MatchingLeashPreview3D, { controlsRefOverride: controls, onErrorChange: setError, onLoadingChange: setIsLoading, onReadyToRevealChange: handleReadyChange, retryNonce: retryNonce })] }), _jsx(CameraControls, { impl: OrbitControls, makeDefault: true, ref: setControls, truckSpeed: 0 })] }));
});
