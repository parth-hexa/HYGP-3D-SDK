// Explicit host contract for the viewer profile. The SDK owns these types and
// the apps satisfy them structurally. Nothing here is a module augmentation or
// a module-level binding: values reach the viewer through ViewerHostProvider.
import { createElement, createContext, useContext, useMemo } from 'react';
import type { ComponentType, ReactNode } from 'react';
import type { PatternStripPlacement } from '@hygp/texture-engine';
import type { PatternGridInput } from '@hygp/texture-engine/browser';
import type { Mesh, Texture } from 'three';

import type { Feature, ProductType } from './catalog';
import { Design3DManager } from './state/design3d/Design3DManager';
import { createLoadTracker, type LoadTracker } from './state/loadTracker';

export type ViewerTextSize = 'SMALL' | 'MEDIUM' | 'LARGE';
export type ViewerBuckleMaterial = 'METAL' | 'PLASTIC' | 'BREAKAWAY';
export type ViewerDeviceTier = 'low' | 'mid' | 'high';
export type ViewerRenderPhase = 'model' | 'texture';
export type ViewerAssetKind = 'glb' | 'hdr' | 'materialHdr' | 'materials';

/** Asset folder used when the host does not set ViewerPorts.assetBasePath. */
export const DEFAULT_ASSET_BASE_PATH = '/hygp-viewer';

/**
 * Resolves a loader URL. Absolute paths, schemes (http:, blob:, data:) pass
 * through unchanged; bare file names are joined onto the asset base.
 */
export function resolveAssetUrl(base: string, url: string): string {
  if (/^(?:[a-z][a-z0-9+.-]*:|\/)/i.test(url)) return url;
  return `${base.replace(/\/+$/, '')}/${url}`;
}

// A pattern as the viewer reads it. Only the fields below are consumed.
export interface PatternHost {
  /** Image URL of the pattern artwork. */
  pngImage?: string | null;
  /** Serialized dataX placement (legacy saved units). */
  dataX?: string | null;
  /**
   * Explicit saved-unit placement. When set, it replaces dataX: the transform
   * comes from resolveExplicitTransform, and the webbing needs grid or pngImage.
   */
  placement?: PatternStripPlacement | null;
  /** Ready strip grid. When set, it is used instead of loading the grid from pngImage. */
  grid?: PatternGridInput | null;
}

export interface ViewerSizeData {
  /** Saved size label, for example "Medium Narrow". */
  size?: string;
  sizeMinLength: string | null;
  sizeMaxLength: string | null;
  width: string | null;
}

export interface ViewerWebbingText {
  /** Text currently shown on the webbing. */
  displayValue: string;
  /** Hex or named colour of the text. */
  selectedColor: string;
  /** Text size preset. */
  size: ViewerTextSize;
  /** Selected font; font_path is the URL used to load the font. */
  selectedFontDescription?: { font_path?: string } | null;
}

export interface ViewerEngravingLine {
  text: string;
  font: number | null;
  fontUrl: string;
  isStretched: boolean;
}

export interface ViewerEngravingManager {
  /** True once engraving artwork is ready to show. */
  isEngravingReady: boolean;
  /** True when the engraving layer should render. */
  showEngraving: boolean;
  /** Engraving lines in order. */
  lines: readonly ViewerEngravingLine[];
  /** Fonts available for engraving, keyed by font id. */
  availableFonts: ReadonlyMap<number, { name?: string; font_path?: string }>;
}

export interface ViewerLeashVariant {
  /** Leash model URL. */
  model?: string | null;
  /** Leash size label used for the pattern strip. */
  size?: string | null;
}

export interface ProductHost {
  productId: ProductType;
  /** Model URL for the selected size (null before a size is chosen). */
  modelPath: string | null;
  /** Plastic buckle model URL for the selected size. */
  plasticModelPath: string | null;
  /** Metal buckle model URL for the selected size. */
  metalModelPath: string | null;
  /** Key identifying the active model variant. */
  activeModelKey: string | null;
  /** Resolved URL of the active model. */
  activeModelUrl: string | null;
  activeFeature: Feature | null;
  sizeManager: {
    selectedSizeKey: string | null;
    selectedSizeData: ViewerSizeData | null;
  };
  textureManager: {
    selectedPattern: PatternHost | null;
    /**
     * Show the plain webbing (normal map, no colour map) when there is no usable
     * pattern. Off by default: the webbing is hidden instead.
     */
    showPlainWebbing?: boolean;
  };
  buckleManager: {
    material: ViewerBuckleMaterial | null;
    isMetal: boolean;
    /** Current metal colour; hex is used for leash preview tinting. */
    currentMetalColor?: { hex?: string } | null;
    /** A hex gates the harness hardware. The harness finish itself is fixed. */
    currentSelectedColorDescription?: { hex?: string } | null;
    /** Current plastic colour; hex is used for plastic hardware tinting. */
    plasticColorDescription?: { hex?: string } | null;
  };
  /** Webbing text. Absent means no text is shown. */
  webbingText?: ViewerWebbingText;
  /** Engraving state. Absent means engraving is not shown. */
  engravingManager?: ViewerEngravingManager;
  /** Matching leash variant for the selected collar. */
  matchingLeashVariant?: ViewerLeashVariant | null;
  /** Matching leash model URL. */
  matchingLeashModelUrl?: string | null;
}

// Preload hooks only. The app's preload store exposes these members.
export interface PreloadProductHost extends ProductHost {
  /** Every model URL that may be preloaded for the product. */
  allModels: readonly string[];
  hasInitialized: boolean;
  webbingText: ViewerWebbingText;
  matchingLeashModelUrl: string | null;
}

export interface ViewerLoadSession {
  loaderId: string;
  shouldShowLoader: boolean;
  productKey: string | null;
}

export interface UiHost {
  /** True while the leash preview scene owns the canvas. */
  isLeashSceneActive: boolean;
  /** False hides the canvas (for example while the UI is blocked). */
  isCanvasVisible: boolean;
  /** True once the default product configuration has loaded. */
  isDefaultLoaded: boolean;
  /** Show or hide the canvas loader. */
  setCanvasLoader(loading: boolean): void;
  /** Start a render session keyed by model URL. */
  beginRenderSession(renderKey: string | null | undefined): void;
  /** Mark a render phase as having started. */
  markRenderSessionPhaseStarted(renderKey: string | null | undefined, phase: ViewerRenderPhase): void;
  /** Mark a render phase as finished. */
  completeRenderSessionPhase(renderKey: string | null | undefined, phase: ViewerRenderPhase): void;
  /** Register an in-flight 3D load for the boot loader. */
  add3DLoadingItem(id: string): void;
  /** Unregister an in-flight 3D load. */
  remove3DLoadingItem(id: string): void;
  /** Start a product 3D load session. */
  beginProduct3DLoad(productKey?: string | null): ViewerLoadSession;
  /** Finish a product 3D load session; commit records the product as loaded. */
  finishProduct3DLoad(session: ViewerLoadSession, commit?: boolean): void;
}

// Preload hooks only.
export interface PreloadUiHost extends UiHost {
  isDataLoading: boolean;
  is3DLoading: boolean;
  setDefaultLoaded(loaded: boolean): void;
}

export interface ViewerWebbingTextProps {
  mesh: Mesh | undefined;
  text: string;
  fontUrl?: string;
  fontFamilyFallback?: string;
  color?: string;
  fontSize?: ViewerTextSize;
  side?: boolean;
}

/** Controller the engraving feature creates for a viewer host. */
export interface ViewerEngravingController {
  /** Engraving colour texture URL, null until generated. */
  readonly imageUrl: string | null;
  /** Engraving normal map URL, null until generated. */
  readonly normalUrl: string | null;
  reset(): void;
}

/**
 * Optional feature that owns the fabric and buckle-svg text code. The core
 * viewer never imports it. Apps pass it to createViewerHost. Absent means no
 * engraving layer and no webbing text.
 */
export interface EngravingFeature {
  createManager(
    host: ViewerHost,
    getPorts: () => ResolvedViewerPorts,
  ): ViewerEngravingController;
  WebbingText: ComponentType<ViewerWebbingTextProps>;
}

export interface ViewerHost {
  designManager: { productManager: ProductHost };
  uiManager: UiHost;
  design3DManager: Design3DManager;
  /** Optional engraving and webbing text feature. */
  engraving?: EngravingFeature;
  /** Reports asset load completion per asset kind. */
  loading?: (key: ViewerAssetKind, done: boolean) => void;
  /** Viewer events the host can observe. */
  events?: {
    /** Called with the pattern texture once it is bound to the scene. */
    onPatternBound?: (map: Texture | null) => void;
    /** Once per applied live revision, separate from mesh binding. */
    onPlacementApplied?: () => void;
  };
}

// Preload hooks only (useDefaults, usePreloadOther).
export interface PreloadHost extends ViewerHost {
  designManager: { productManager: PreloadProductHost };
  uiManager: PreloadUiHost;
}

// App supplied callbacks. Every member has a safe default.
export interface ViewerPorts {
  /** Records a user interaction with the 3D view. Default: no-op. */
  senseInteract?(): void;
  /** Classifies the device for quality settings. Default: 'high'. */
  detectDeviceTier?(): ViewerDeviceTier;
  /** Writes a boot-log line. Default: no-op. */
  launchBootLog?(step: string, payload: Record<string, unknown>): void;
  /** Loader shown over the canvas. Default: renders nothing. */
  CanvasLoader?: ComponentType;
  /** Reads the product from the route. Default: returns null. */
  useRouteProduct?: () => ProductType | null;
  /** Folder for texture, HDR and normal map files. Default: DEFAULT_ASSET_BASE_PATH. */
  assetBasePath?: string;
}

export interface ResolvedViewerPorts {
  senseInteract: () => void;
  detectDeviceTier: () => ViewerDeviceTier;
  launchBootLog: (step: string, payload: Record<string, unknown>) => void;
  CanvasLoader: ComponentType;
  useRouteProduct: () => ProductType | null;
  assetBasePath: string;
}

const NoLoader: ComponentType = () => null;
const noRouteProduct = (): ProductType | null => null;

export function resolveViewerPorts(ports?: ViewerPorts): ResolvedViewerPorts {
  return {
    senseInteract: ports?.senseInteract ?? (() => undefined),
    detectDeviceTier: ports?.detectDeviceTier ?? (() => 'high'),
    launchBootLog: ports?.launchBootLog ?? (() => undefined),
    CanvasLoader: ports?.CanvasLoader ?? NoLoader,
    useRouteProduct: ports?.useRouteProduct ?? noRouteProduct,
    assetBasePath: ports?.assetBasePath ?? DEFAULT_ASSET_BASE_PATH,
  };
}

export function createNoopUiHost(): UiHost {
  return {
    isLeashSceneActive: false,
    isCanvasVisible: true,
    isDefaultLoaded: true,
    setCanvasLoader: () => undefined,
    beginRenderSession: () => undefined,
    markRenderSessionPhaseStarted: () => undefined,
    completeRenderSessionPhase: () => undefined,
    add3DLoadingItem: () => undefined,
    remove3DLoadingItem: () => undefined,
    beginProduct3DLoad: (productKey) => ({
      loaderId: '',
      shouldShowLoader: false,
      productKey: productKey ?? null,
    }),
    finishProduct3DLoad: () => undefined,
  };
}

export function createViewerHost(parts: {
  designManager: ViewerHost['designManager'];
  /** Live UI host. Kept by reference so getters and MobX observables still work. */
  uiManager?: UiHost;
  engraving?: EngravingFeature;
  loading?: ViewerHost['loading'];
  events?: ViewerHost['events'];
}): ViewerHost {
  let design3D: Design3DManager | null = null;
  // The getter lets managers read host.design3DManager once it is created below.
  const host: ViewerHost = {
    designManager: parts.designManager,
    uiManager: parts.uiManager ?? createNoopUiHost(),
    get design3DManager(): Design3DManager {
      if (!design3D) throw Error('Design3DManager is not ready');
      return design3D;
    },
    engraving: parts.engraving,
    loading: parts.loading,
    events: parts.events,
  };
  design3D = new Design3DManager(host);
  return host;
}

const ViewerHostContext = createContext<ViewerHost | null>(null);
const ViewerPortsContext = createContext<ResolvedViewerPorts>(
  resolveViewerPorts(),
);

export function ViewerHostProvider({
  host,
  ports,
  children,
}: {
  host: ViewerHost;
  ports?: ViewerPorts;
  children?: ReactNode;
}) {
  const resolved = useMemo(() => resolveViewerPorts(ports), [ports]);
  // Plain field, not observable: the managers read it when they need a callback.
  host.design3DManager.ports = resolved;
  return createElement(
    ViewerHostContext.Provider,
    { value: host },
    createElement(ViewerPortsContext.Provider, { value: resolved }, children),
  );
}

// Name kept from the End User app so existing call sites stay unchanged.
// Preload hooks pass their narrower host type as H.
export function useMainContext<H extends ViewerHost = ViewerHost>(): H {
  const host = useContext(ViewerHostContext);
  if (!host) {
    throw new Error(
      'Viewer host is not initialized. Wrap the viewer with ViewerHostProvider.',
    );
  }
  return host as H;
}

/**
 * Event sink the Viewer provides to the loaders under it. It calls the host's
 * own callbacks first, then the Viewer props. Loaders read it through
 * useViewerEventSink, so the host object is never mutated during render.
 */
export interface ViewerEventSink {
  readonly performance?: import('./state/performance').ViewerPerformance;
  /**
   * Holds asset loads pending. Loaders call loads.begin(kind) while they wait
   * and call the returned end() on success, failure or unmount.
   */
  readonly loads: LoadTracker;
  /**
   * Pattern map bound to a webbing mesh. Fired per mesh, so a harness fires once
   * per webbing mesh. null when the load failed or gave nothing.
   */
  patternBound(map: Texture | null): void;
}

const ViewerEventSinkContext = createContext<ViewerEventSink | null>(null);
export const ViewerEventSinkProvider = ViewerEventSinkContext.Provider;

const hostSinks = new WeakMap<ViewerHost, ViewerEventSink>();

// Outside a Viewer the sink reports to the host callbacks. One per host, so
// loads begun by different hooks on the same host share one tracker.
function hostSink(host: ViewerHost): ViewerEventSink {
  let sink = hostSinks.get(host);
  if (!sink) {
    sink = {
      loads: createLoadTracker((key, done) => host.loading?.(key, done)),
      patternBound: (map) => host.events?.onPatternBound?.(map),
    };
    hostSinks.set(host, sink);
  }
  return sink;
}

/** Sink for the current subtree. Falls back to the host callbacks outside a Viewer. */
export function useViewerEventSink(): ViewerEventSink {
  const host = useMainContext();
  const sink = useContext(ViewerEventSinkContext);
  return sink ?? hostSink(host);
}

export function useViewerPorts(): ResolvedViewerPorts {
  return useContext(ViewerPortsContext);
}
