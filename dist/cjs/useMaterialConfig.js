"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useMaterialConfig = useMaterialConfig;
const react_1 = require("react");
const DEFAULT_ENV_MAP_INTENSITY = 6.5;
function useMaterialConfig({ material, normalMap, side, map, envMap, envMapIntensity = DEFAULT_ENV_MAP_INTENSITY, }) {
    (0, react_1.useEffect)(() => {
        // Only a compatible colour-map swap is uniform-only. Rebuild for changes
        // to normal/environment maps, presence, UV channel or shader variants.
        const previous = material.map;
        const sameProgram = previous && map &&
            previous.channel === map.channel && previous.mapping === map.mapping &&
            previous.colorSpace === map.colorSpace && previous.constructor === map.constructor &&
            material.side === side && material.normalMap === (normalMap ?? null) &&
            material.envMap === (envMap ?? null);
        material.normalMap = normalMap ?? null;
        material.side = side;
        material.map = map ?? null;
        material.envMap = envMap ?? null;
        material.envMapIntensity = envMapIntensity;
        if (!sameProgram)
            material.needsUpdate = true;
    }, [material, normalMap, side, map, envMap, envMapIntensity]);
}
//# sourceMappingURL=useMaterialConfig.js.map