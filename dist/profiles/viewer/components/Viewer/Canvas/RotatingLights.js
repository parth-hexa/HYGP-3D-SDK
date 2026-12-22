import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
export const RotatingLights = () => {
    const light1 = useRef(null);
    const light2 = useRef(null);
    useFrame(({ clock }) => {
        const t = clock.getElapsedTime();
        const radius = 150;
        const speed = 0.5;
        if (light1.current) {
            light1.current.position.x = Math.cos(t * speed) * radius;
            light1.current.position.z = Math.sin(t * speed) * radius;
            light1.current.position.y = 80;
        }
        if (light2.current) {
            light2.current.position.x = Math.cos(t * speed + Math.PI) * radius;
            light2.current.position.z = Math.sin(t * speed + Math.PI) * radius;
            light2.current.position.y = 60;
        }
    });
    return (_jsxs(_Fragment, { children: [_jsx("directionalLight", { ref: light1, intensity: 1.2, color: '#fff5e6' }), _jsx("directionalLight", { ref: light2, intensity: 0.8, color: '#e6f0ff' })] }));
};
