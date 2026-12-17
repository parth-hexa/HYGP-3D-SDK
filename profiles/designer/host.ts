// The Vite host augments this interface with its state and callback types.
// Only callbacks are bound at startup. State is read through React context.
export interface Bindings {}
export type StateManager = Bindings['StateManager'];
export type ProductStore = Bindings['ProductStore'];
export type LoadingManager = Bindings['LoadingManager'];
export let useMainContext: Bindings['useMainContext'];
export let Logger: Bindings['Logger'];

export function bindViewer(ports: Pick<Bindings, 'useMainContext' | 'Logger'>) {
  ({ useMainContext, Logger } = ports);
}
