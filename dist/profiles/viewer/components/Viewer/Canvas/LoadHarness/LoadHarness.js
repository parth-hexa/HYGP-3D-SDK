import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { EffectComposer } from '../../../../FrameQuality.js';
import { Bloom, N8AO } from '@react-three/postprocessing';
import { observer } from 'mobx-react-lite';
import { BlendFunction } from 'postprocessing';
import { useRef } from 'react';
import { useMainContext } from '../../../../host.js';
import { useModel } from '../../../../hooks/useModel.js';
import { useModelRotation } from '../../../../hooks/useModelRotation.js';
import { DesignHardware } from '../DesignHardware.js';
import { LoadContactShadows } from '../LoadContactShadows.js';
import WebGroup from './WebGroup.js';
const LoadHarness = observer(({ url }) => {
    const { design3DManager, uiManager } = useMainContext();
    const { modelRotationManager } = design3DManager;
    const groupRef = useRef(null);
    // Parent of the whole harness assembly; rotated by user drags instead of
    // orbiting the camera (see ModelRotationManager).
    const rotationPivotRef = useRef(null);
    useModel(url);
    useModelRotation(rotationPivotRef, groupRef);
    return (_jsxs(_Fragment, { children: [_jsx("group", { ref: rotationPivotRef, children: _jsxs("group", { ref: groupRef, children: [_jsx(DesignHardware, { family: "harness" }), _jsx(WebGroup, {})] }) }), !uiManager.isLeashSceneActive && (_jsx(LoadContactShadows, { groupRef: groupRef, updateUrl: url, far: 350, getTransformVersion: () => modelRotationManager.orientationVersion })), !uiManager.isLeashSceneActive && (_jsxs(EffectComposer, { autoClear: false, enableNormalPass: true, children: [_jsx(N8AO, { aoRadius: 80, distanceFalloff: 0.1, intensity: 2, screenSpaceRadius: true, halfRes: true }), _jsx(Bloom, { mipmapBlur: true, intensity: 0.4, levels: 100, luminanceThreshold: 0.2, luminanceSmoothing: 200, height: 300, width: 300, blendFunction: BlendFunction.LIGHTEN })] }))] }));
});
export default LoadHarness;
