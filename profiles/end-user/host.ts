// The Vite host augments this interface with its state and callback types.
// Only callbacks are bound at startup. State is read through React context.
export interface Bindings {}
export type StateManager = Bindings['StateManager'];
export type Features = Bindings['Features'];
export type ProductSizeType = Bindings['ProductSizeType'];
export type TextSize = Bindings['TextSize'];
export let useMainContext: Bindings['useMainContext'];
export let senseInteract: Bindings['senseInteract'];
export let detectDeviceTier: Bindings['detectDeviceTier'];
export let launchBootLog: Bindings['launchBootLog'];
export let CanvasLoader: Bindings['CanvasLoader'];
export let useRouteProduct: Bindings['useRouteProduct'];

export function bindViewer(ports: Pick<Bindings, 'useMainContext' | 'senseInteract' | 'detectDeviceTier' | 'launchBootLog' | 'CanvasLoader' | 'useRouteProduct'>) {
  ({ useMainContext, senseInteract, detectDeviceTier, launchBootLog, CanvasLoader, useRouteProduct } = ports);
}
