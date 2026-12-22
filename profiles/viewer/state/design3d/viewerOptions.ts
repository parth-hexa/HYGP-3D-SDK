// Opt-in viewer features. Every flag defaults to off, so a host that renders
// <Viewer /> without props gets the plain model, framed and draggable.
export interface ViewerOptions {
  /** Automatic Feature.DESIGN auto-rotation of the camera. */
  introRotation: boolean;
  /** Match the End User harness summary without changing the camera preset. */
  endUserHarnessPreview: boolean;
  /** Hand gesture intro over the canvas. */
  handHint: boolean;
  /** Automatic top-down collar move that shows the 3D size guide. */
  sizeGuide: boolean;
  /** Leash preview scene and its camera bridge. */
  leashPreview: boolean;
  /** Webbing text through the optional engraving feature. */
  webbingText: boolean;
}

export const DEFAULT_VIEWER_OPTIONS: ViewerOptions = {
  introRotation: false,
  endUserHarnessPreview: false,
  handHint: false,
  sizeGuide: false,
  leashPreview: false,
  webbingText: false,
};
