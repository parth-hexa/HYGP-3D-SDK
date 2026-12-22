export const LOAD_KINDS = [
    'glb',
    'hdr',
    'materialHdr',
    'materials',
];
export function createLoadTracker(report, kinds = LOAD_KINDS) {
    const pending = new Map();
    const reported = new Map();
    const emit = (kind, done) => {
        if (reported.get(kind) === done)
            return;
        reported.set(kind, done);
        report(kind, done);
    };
    const setFor = (kind) => {
        let set = pending.get(kind);
        if (!set) {
            set = new Set();
            pending.set(kind, set);
        }
        return set;
    };
    const textures = new Set();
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
            if (wasIdle)
                emit(kind, false);
            let ended = false;
            return () => {
                if (ended)
                    return;
                ended = true;
                // abort() clears the set, so a late end() finds nothing to remove.
                if (!set.delete(token))
                    return;
                if (set.size === 0)
                    emit(kind, true);
            };
        },
        settle() {
            for (const kind of kinds) {
                if (setFor(kind).size === 0)
                    emit(kind, true);
            }
        },
        abort() {
            textures.clear();
            for (const kind of kinds)
                setFor(kind).clear();
            for (const kind of kinds)
                emit(kind, true);
        },
        pendingCount(kind) {
            return pending.get(kind)?.size ?? 0;
        },
    };
}
