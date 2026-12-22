import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { AccumulativeShadows, RandomizedLight } from '@react-three/drei';
import { observer } from 'mobx-react-lite';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useModel } from '../../../../hooks/useModel.js';
import DesignWebbing from '../DesignWebbing.js';
import { Stitches } from '../LoadCollar/Stitches.js';
const LoadBandana = observer(({ url }) => {
    useModel(url);
    const groupRef = useRef(null);
    const [minY, setMinY] = useState(0);
    const [size, setSize] = useState(new THREE.Vector3(0, 0, 0));
    const applyBounds = (bounds) => {
        if (bounds.isEmpty()) {
            setMinY(0);
            setSize(new THREE.Vector3(0, 0, 0));
            return;
        }
        setMinY(bounds.min.y);
        const size = new THREE.Vector3();
        bounds.getSize(size);
        setSize(size);
    };
    useEffect(() => {
        const frame = requestAnimationFrame(() => {
            const group = groupRef.current;
            if (!group)
                return;
            group.updateWorldMatrix(true, true);
            applyBounds(new THREE.Box3().setFromObject(group));
        });
        return () => cancelAnimationFrame(frame);
    }, [url]);
    return (_jsxs(_Fragment, { children: [_jsxs("group", { ref: groupRef, children: [_jsx(DesignWebbing, { texturedName: "Base", side: true, normalRepeat: [5.7, 5.7], rasterHeight: 1024, useLegacyBandanaTransform: true }), _jsx(Stitches, { useBandanaStitchedMaterial: true })] }), _jsx(AccumulativeShadows, { position: [0, minY, 0], color: "#ffffff", temporal: false, frames: 120, alphaTest: 0.5, scale: size.z * 5, children: _jsx(RandomizedLight, { size: size.z, amount: 2, radius: 50, intensity: 0.8 * Math.PI, ambient: 0.35, position: [-5, 100, 150] }) })] }));
});
export default LoadBandana;
