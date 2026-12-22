import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
// Fiber measures the canvas through a 50 ms debounce, so a pane drag only
// resized it after the pointer paused. Apply each size and draw it here, before
// the browser paints. Fiber's own later measurement is then a no-op.
export function ResizeSync() {
    const get = useThree((s) => s.get);
    const gl = useThree((s) => s.gl);
    useEffect(() => {
        const container = gl.domElement.parentElement;
        if (!container || typeof ResizeObserver === 'undefined')
            return;
        const observer = new ResizeObserver(() => {
            const { size, setSize, advance } = get();
            const width = container.clientWidth;
            const height = container.clientHeight;
            if (!width || !height)
                return;
            if (width === size.width && height === size.height)
                return;
            setSize(width, height, size.top, size.left);
            advance(performance.now(), false);
        });
        observer.observe(container);
        return () => observer.disconnect();
    }, [get, gl]);
    return null;
}
