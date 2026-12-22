import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Html } from '@react-three/drei';
import { EffectComposer } from '../../../../FrameQuality.js';
import { Bloom, N8AO } from '@react-three/postprocessing';
import { observer } from 'mobx-react-lite';
import { BlendFunction } from 'postprocessing';
import { useCallback, useRef } from 'react';
import * as THREE from 'three';
import { useMainContext, useViewerPorts } from '../../../../host.js';
import { useModel } from '../../../../hooks/useModel.js';
import { Feature } from '../../../../catalog.js';
import { DesignEngraving, DesignHardware } from '../DesignHardware.js';
import DesignWebbing from '../DesignWebbing.js';
import { LoadContactShadows } from '../LoadContactShadows.js';
import { RotatingLights } from '../RotatingLights.js';
import { SizeGuide3D } from '../SizeGuide3D.js';
import { WebbingTextSlot } from '../WebbingTextSlot.js';
import { Stitches } from './Stitches.js';
export const LoadCollar = observer(({ url, plasticUrl, metalUrl }) => {
    const { webTextMesh, webbingText } = useModel(url, plasticUrl, metalUrl);
    const { designManager, design3DManager, uiManager } = useMainContext();
    const { CanvasLoader } = useViewerPorts();
    const { productManager } = designManager;
    const { engravingManager } = productManager;
    const groupRef = useRef(null);
    const planeMesh = design3DManager.meshManager.planeMesh;
    const centerOfPlane = new THREE.Vector3();
    if (planeMesh) {
        planeMesh.getWorldPosition(centerOfPlane);
    }
    const handleCameraRef = useCallback((group) => {
        if (group) {
            design3DManager.meshManager.setCollarMeshWithSizeGuide(group);
        }
    }, [design3DManager.meshManager]);
    return (_jsxs(_Fragment, { children: [_jsxs("group", { ref: handleCameraRef, children: [_jsxs("group", { ref: groupRef, children: [_jsx(DesignHardware, { family: "collar" }), _jsx(Stitches, {}), _jsx(DesignWebbing, { texturedName: "Web", normalRepeat: [0.7, 0.7] }), engravingManager?.isEngravingReady &&
                                engravingManager.showEngraving ? (_jsx(DesignEngraving, {})) : (planeMesh &&
                                design3DManager.engraving3Dmanager !== null &&
                                !uiManager.isLeashSceneActive &&
                                designManager.productManager.activeFeature ===
                                    Feature.ENGRAVING && (_jsx(Html, { transform: true, center: true, occlude: 'raycast', sprite: false, scale: new THREE.Vector3(5, 5, 5), position: [
                                    centerOfPlane.x,
                                    centerOfPlane.y,
                                    centerOfPlane.z + 1,
                                ], children: _jsx(CanvasLoader, {}) }))), _jsx(WebbingTextSlot, { mesh: webTextMesh, webbingText: webbingText })] }), _jsx(SizeGuide3D, { object: groupRef.current, tubeRadius: 0.3, webTextMesh: webTextMesh, sizeData: productManager.sizeManager.selectedSizeData, isVisible: design3DManager.show3DSizeGuide &&
                            !design3DManager.isTakingScreenshot &&
                            !uiManager.isLeashSceneActive })] }), !uiManager.isLeashSceneActive && (_jsx(LoadContactShadows, { groupRef: groupRef, updateUrl: url, far: 100 })), !uiManager.isLeashSceneActive && (_jsxs(_Fragment, { children: [_jsx(RotatingLights, {}), _jsxs(EffectComposer, { autoClear: false, enableNormalPass: true, children: [_jsx(N8AO, { aoRadius: 80, distanceFalloff: 0.1, intensity: 2, screenSpaceRadius: true, halfRes: true }), _jsx(Bloom, { mipmapBlur: true, intensity: 0.4, levels: 100, luminanceThreshold: 0.2, luminanceSmoothing: 200, height: 300, width: 300, blendFunction: BlendFunction.LIGHTEN })] })] }))] }));
});
