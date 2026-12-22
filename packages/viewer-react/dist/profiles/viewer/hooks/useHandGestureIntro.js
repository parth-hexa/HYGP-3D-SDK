import { useEffect, useRef, useState } from 'react';
const TOTAL_DURATION = 2600;
const MAX_HAND_MOVE = 80;
const MAX_ROTATION = Math.PI / 5;
export const useHandGestureIntro = ({ enabled = true, isReady, controls, isUserControlling, onComplete, }) => {
    const hasAnimated = useRef(false);
    const [handX, setHandX] = useState(0);
    const [showHand, setShowHand] = useState(false);
    const hideHandTimeoutRef = useRef(null);
    useEffect(() => {
        if (!controls)
            return;
        if (!enabled) {
            if (isReady)
                onComplete(true);
            return;
        }
        if (isUserControlling) {
            setHandX(0);
            setShowHand(false);
            onComplete(true);
            return;
        }
        if (!isReady || hasAnimated.current)
            return;
        hasAnimated.current = true;
        let originalSmoothTime = controls.smoothTime;
        controls.smoothTime = 0.6;
        const startAzimuth = controls.azimuthAngle;
        const startPolar = controls.polarAngle;
        let animationFrame;
        let startTime = null;
        setShowHand(true);
        const animate = (timestamp) => {
            startTime ??= timestamp;
            const progress = Math.min((timestamp - startTime) / TOTAL_DURATION, 1);
            const wave = Math.sin(progress * Math.PI * 2);
            setHandX(wave * MAX_HAND_MOVE);
            void controls.rotateTo(startAzimuth - wave * MAX_ROTATION, startPolar, false);
            if (progress < 1) {
                animationFrame = requestAnimationFrame(animate);
            }
            else {
                setHandX(0);
                void controls.rotateTo(startAzimuth, startPolar, false);
                if (originalSmoothTime !== null) {
                    controls.smoothTime = originalSmoothTime;
                    originalSmoothTime = null;
                }
                hideHandTimeoutRef.current = setTimeout(() => setShowHand(false), 300);
                onComplete(true);
            }
        };
        animationFrame = requestAnimationFrame(animate);
        return () => {
            cancelAnimationFrame(animationFrame);
            if (hideHandTimeoutRef.current !== null) {
                clearTimeout(hideHandTimeoutRef.current);
                hideHandTimeoutRef.current = null;
            }
            if (originalSmoothTime !== null) {
                controls.smoothTime = originalSmoothTime;
                originalSmoothTime = null;
            }
            if (isUserControlling) {
                setHandX(0);
                setShowHand(false);
                onComplete(true);
            }
        };
    }, [controls, enabled, isReady, isUserControlling, onComplete]);
    const handStyle = {
        height: '64px',
        left: '50%',
        opacity: showHand ? 1 : 0,
        pointerEvents: 'none',
        position: 'absolute',
        top: '65%',
        transform: `translate(calc(-50% + ${handX}px), -50%)`,
        transition: 'opacity 0.3s ease',
        width: '64px',
        zIndex: 20,
    };
    return { handStyle, showHand };
};
