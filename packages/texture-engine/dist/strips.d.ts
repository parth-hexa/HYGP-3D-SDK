import { type PatternStripPlacement } from './index.js';
export declare function createStripCache(resolveUrl: (url: string) => string): {
    patternStripCacheKey: (imageUrl: string, placement: PatternStripPlacement) => string;
    peekCachedCollarPatternStrip: (imageUrl: string, placement: PatternStripPlacement) => string | null;
    renderCollarPatternStrip: (imageUrl: string, placement: PatternStripPlacement) => Promise<string | null>;
    resetPatternStripQueuesForTests: () => void;
};
