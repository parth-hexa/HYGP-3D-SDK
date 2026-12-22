import { Engraving3Dmanager } from './Engraving3Dmanager.js';
import { WebbingText } from './WebbingText.js';
export { Engraving3Dmanager } from './Engraving3Dmanager.js';
export { useWebbingTextAssets } from './useWebbingTextAssets.js';
export { WebbingText } from './WebbingText.js';
export const engravingFeature = {
    createManager: (host, getPorts) => new Engraving3Dmanager(host, getPorts),
    WebbingText,
};
