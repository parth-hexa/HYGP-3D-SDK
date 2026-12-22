import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { OrthographicCamera, PerspectiveCamera } from 'three';
/**
 * Canvas `resize` option for a stretched viewer. Fiber measures the container
 * through these debounces, so it reallocates once, after the size settles.
 */
export const SETTLED_RESIZE = { scroll: true, debounce: { scroll: 150, resize: 150 } };
const containerSize = (state) => state.gl.domElement.parentElement?.getBoundingClientRect();
/** Gives the drawing buffer its real size now. Captures need this mid-resize. */
export function settleSize(state) {
    const rect = containerSize(state);
    if (!rect?.width || !rect.height)
        return;
    const { size, setSize } = state;
    if (rect.width === size.width && rect.height === size.height)
        return;
    setSize(rect.width, rect.height, rect.top, rect.left);
}
/** Shows the existing buffer at a new size, with a projection that cancels the stretch. */
export function stretchCanvas({ gl, camera }, width, height) {
    gl.domElement.style.width = `${width}px`;
    gl.domElement.style.height = `${height}px`;
    if (camera instanceof PerspectiveCamera) {
        camera.aspect = width / height;
    }
    else if (camera instanceof OrthographicCamera) {
        camera.left = width / -2;
        camera.right = width / 2;
        camera.top = height / 2;
        camera.bottom = height / -2;
    }
    camera.updateProjectionMatrix();
}
/**
 * Keeps the canvas filling its container on every frame of a resize.
 *
 * Reallocating the 3D view's post-processing buffers takes longer than a frame,
 * so by default a moving size only stretches the canvas (see SETTLED_RESIZE).
 * `live` reallocates on each change, for a canvas without post-processing.
 */
export function ResizeSync({ live = false }) {
    const get = useThree((s) => s.get);
    const gl = useThree((s) => s.gl);
    const shown = useRef({ width: 0, height: 0 });
    // Runs before the camera refit (-1.5), so size, camera and image agree.
    useFrame((state) => {
        const rect = containerSize(state);
        if (!rect?.width || !rect.height)
            return;
        const { width, height } = rect;
        const { size } = state;
        const settled = width === size.width && height === size.height;
        if (settled && width === shown.current.width && height === shown.current.height)
            return;
        shown.current = { width, height };
        if (live)
            settleSize(state);
        else
            stretchCanvas(state, width, height);
    }, -2);
    useEffect(() => {
        const container = gl.domElement.parentElement;
        if (!container || typeof ResizeObserver === 'undefined')
            return;
        // Usually the frame loop has already drawn this size. Draw here, before the
        // browser paints, only when it has not: a demand canvas or a late layout.
        const observer = new ResizeObserver(() => {
            const { width, height } = container.getBoundingClientRect();
            if (!width || !height)
                return;
            if (width === shown.current.width && height === shown.current.height)
                return;
            get().advance(performance.now(), false);
        });
        observer.observe(container);
        return () => observer.disconnect();
    }, [get, gl]);
    return null;
}
