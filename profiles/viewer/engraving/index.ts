// Engraving and webbing text feature. This is the only viewer module that
// imports fabric and @hygp/buckle-svg. Apps import it from
// '@hygp/viewer-react/viewer/engraving' and pass it to createViewerHost, so
// the core viewer stays free of both.
import type { EngravingFeature } from '../host';
import { Engraving3Dmanager } from './Engraving3Dmanager';
import { WebbingText } from './WebbingText';

export { Engraving3Dmanager } from './Engraving3Dmanager';
export { useWebbingTextAssets } from './useWebbingTextAssets';
export { WebbingText, type WebbingTextProps } from './WebbingText';

export const engravingFeature: EngravingFeature = {
  createManager: (host, getPorts) => new Engraving3Dmanager(host, getPorts),
  WebbingText,
};
