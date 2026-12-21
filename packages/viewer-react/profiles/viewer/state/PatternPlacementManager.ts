import { comparer, computed, reaction } from 'mobx';
import type { Texture } from 'three';
import type { ViewerHost } from '../host';
import { placeLiveMap } from '../components/Viewer/Canvas/patternMap';

type Binding = { map: Texture; flat: boolean; invalidate: () => void };
type Group = { productKey?: string; bindings: Set<Binding> };

// One manager per host, shared by both Fiber roots. React observes only source
// identity. A single reaction wakes sleeping canvases on the first edit.
export class PatternPlacementManager {
  constructor(private host: ViewerHost) {}

  readonly source = computed(() => {
    const { selectedPattern: pattern, showPlainWebbing } =
      this.host.designManager.productManager.textureManager;
    return {
      grid: pattern?.grid ?? null,
      texturePath: pattern?.pngImage ?? null,
      dataX: pattern?.placement ? null : pattern?.dataX ?? null,
      explicit: Boolean(pattern?.placement),
      showPlainWebbing,
    };
  }, { equals: comparer.shallow });

  private read = () => {
    const placement = this.host.designManager.productManager.textureManager.selectedPattern?.placement;
    if (!placement) return null;
    const { scale, translateX, translateY } = placement;
    return { scale, translateX, translateY };
  };

  private groups = new Map<string, Group>();
  private stop?: () => void;
  private dirty = false;

  bind(map: Texture, productKey: string | undefined, invalidate: () => void, flat: boolean) {
    // Resolve invariant dimensions and projection once per binding. Matching
    // meshes can copy the same UVs without sharing mutable texture state.
    const { width, height, legacy } = map.userData;
    const key = JSON.stringify([productKey, width, height, Boolean(legacy)]);
    let group = this.groups.get(key);
    if (!group) {
      group = { productKey, bindings: new Set() };
      this.groups.set(key, group);
    }
    const binding = { map, invalidate, flat };
    group.bindings.add(binding);
    this.stop ??= reaction(this.read, () => {
      if (this.dirty) return;
      this.dirty = true;
      for (const { bindings } of this.groups.values()) {
        for (const item of bindings) item.invalidate();
      }
    }, { equals: comparer.shallow });

    const current = this.read();
    if (current) placeLiveMap(map, current, productKey);
    invalidate();
    return () => {
      if (!group.bindings.delete(binding)) return;
      if (!group.bindings.size) this.groups.delete(key);
      if (!this.groups.size) {
        this.stop?.();
        this.stop = undefined;
        this.dirty = false;
      }
    };
  }

  // Either root (including a forced screenshot frame) can run first.
  flush() {
    if (!this.dirty) return;
    this.dirty = false;
    const placement = this.read();
    if (!placement) return;
    let hasWebbing = false;
    for (const { productKey, bindings } of this.groups.values()) {
      let first: Texture | undefined;
      for (const { map, flat } of bindings) {
        if (!flat) hasWebbing = true;
        if (!first) {
          placeLiveMap(map, placement, productKey);
          first = map;
        } else {
          map.repeat.copy(first.repeat);
          map.offset.copy(first.offset);
        }
      }
    }
    if (hasWebbing) this.host.events?.onPlacementApplied?.();
  }
}

const managers = new WeakMap<ViewerHost, PatternPlacementManager>();
export function placementsFor(host: ViewerHost) {
  let manager = managers.get(host);
  if (!manager) managers.set(host, manager = new PatternPlacementManager(host));
  return manager;
}
