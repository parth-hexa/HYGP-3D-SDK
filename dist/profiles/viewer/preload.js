// Preload hooks and the shared asset cache. Exported as @hygp/viewer-react/viewer/preload.
// Hosts call these under a ViewerHostProvider.
export { useDefaults } from './hooks/viewerHook/useDefaults.js';
export { usePreloadOther } from './hooks/viewerHook/usePreloadOther.js';
export { CachedAssets, usePatternPreload } from './loaders/CachedAssets.js';
