import { useMainContext, useViewerEventSink } from '../host.js';
import { placementsFor } from '../state/PatternPlacementManager.js';
// Keep the original prop-driven path for consumers without an observable
// live placement, including static and saved dataX viewers.
export function usePatternSource() {
    const host = useMainContext();
    const { performance } = useViewerEventSink();
    if (performance?.livePlacement) {
        const manager = placementsFor(host);
        const source = manager.source.get();
        return { ...source, placement: null, manager: source.explicit ? manager : undefined };
    }
    const { selectedPattern: pattern, showPlainWebbing } = host.designManager.productManager.textureManager;
    return {
        grid: pattern?.grid ?? null,
        texturePath: pattern?.pngImage ?? null,
        dataX: pattern?.dataX ?? null,
        placement: pattern?.placement ?? null,
        showPlainWebbing,
        manager: undefined,
    };
}
