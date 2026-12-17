// Preload hooks and the shared asset cache. Exported as @hygp/viewer-react/viewer/preload.
// Hosts call these under a ViewerHostProvider.
export { useDefaults } from './hooks/viewerHook/useDefaults';
export { usePreloadOther } from './hooks/viewerHook/usePreloadOther';
export { CachedAssets, usePatternPreload } from './loaders/CachedAssets';
