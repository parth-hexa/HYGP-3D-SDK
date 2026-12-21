// Per-Viewer load tracker. Each begin() holds one asset kind pending until its
// end() runs. The report fires only when a kind changes state: false when the
// first load of an idle kind starts, true when its last load ends or settle()
// finds it idle. Identical values are never repeated.
import type { ViewerAssetKind } from '../host';

export type LoadKind = ViewerAssetKind;

export const LOAD_KINDS: readonly LoadKind[] = [
  'glb',
  'hdr',
  'materialHdr',
  'materials',
];

export interface LoadTracker {
  readonly pendingTextures: number;
  beginTexture(): () => void;
  /** Holds one load of kind pending. The returned end() is idempotent. */
  begin(kind: LoadKind): () => void;
  /** Reports true for every tracked kind with nothing pending. */
  settle(): void;
  /** Drops every pending load and reports every tracked kind true. */
  abort(): void;
  /** Number of pending loads of kind. */
  pendingCount(kind: LoadKind): number;
}

export function createLoadTracker(
  report: (kind: LoadKind, done: boolean) => void,
  kinds: readonly LoadKind[] = LOAD_KINDS,
): LoadTracker {
  const pending = new Map<LoadKind, Set<object>>();
  const reported = new Map<LoadKind, boolean>();

  const emit = (kind: LoadKind, done: boolean) => {
    if (reported.get(kind) === done) return;
    reported.set(kind, done);
    report(kind, done);
  };
  const setFor = (kind: LoadKind): Set<object> => {
    let set = pending.get(kind);
    if (!set) {
      set = new Set<object>();
      pending.set(kind, set);
    }
    return set;
  };

  const textures = new Set<object>();
  return {
    get pendingTextures() { return textures.size; },
    beginTexture() {
      const token = {};
      textures.add(token);
      return () => { textures.delete(token); };
    },
    begin(kind) {
      const set = setFor(kind);
      const wasIdle = set.size === 0;
      const token = {};
      set.add(token);
      if (wasIdle) emit(kind, false);
      let ended = false;
      return () => {
        if (ended) return;
        ended = true;
        // abort() clears the set, so a late end() finds nothing to remove.
        if (!set.delete(token)) return;
        if (set.size === 0) emit(kind, true);
      };
    },
    settle() {
      for (const kind of kinds) {
        if (setFor(kind).size === 0) emit(kind, true);
      }
    },
    abort() {
      textures.clear();
      for (const kind of kinds) setFor(kind).clear();
      for (const kind of kinds) emit(kind, true);
    },
    pendingCount(kind) {
      return pending.get(kind)?.size ?? 0;
    },
  };
}
