import { useCallback, useEffect, useRef } from 'react';
export const useFitModel = ({ controlsRef, mesh, fitKey, onComplete, }) => {
    const lastFittedKeyRef = useRef(null);
    const lastFittedMeshUuidRef = useRef(null);
    const fitKeyRef = useRef(fitKey);
    fitKeyRef.current = fitKey;
    const timeoutRef = useRef(null);
    const fitModel = useCallback(() => {
        if (!mesh || !controlsRef)
            return;
        // Cancel any pending completion callback
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
            timeoutRef.current = null;
        }
        if (fitKeyRef.current !== undefined) {
            if (fitKeyRef.current === lastFittedKeyRef.current)
                return;
            if (mesh.uuid === lastFittedMeshUuidRef.current)
                return;
        }
        const runFit = () => {
            const startJson = controlsRef.toJSON();
            controlsRef.rotateTo(0, Math.PI / 2);
            controlsRef.fitToBox(mesh, true, {
                paddingBottom: 40,
                paddingLeft: 40,
                paddingRight: 40,
                paddingTop: 40,
            });
            controlsRef.rotateTo(0, Math.PI / 2.15, true);
            const endJson = controlsRef.toJSON();
            controlsRef.fromJSON(startJson, false);
            controlsRef.fromJSON(endJson, true);
            timeoutRef.current = setTimeout(() => {
                onComplete(true);
                timeoutRef.current = null;
            }, 2000);
        };
        runFit();
        if (fitKeyRef.current !== undefined) {
            lastFittedKeyRef.current = fitKeyRef.current;
            lastFittedMeshUuidRef.current = mesh.uuid;
        }
    }, [mesh, controlsRef, onComplete]);
    useEffect(() => {
        fitModel();
    }, [fitModel]);
};
