"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.patternMap = patternMap;
exports.PatternWebbing = PatternWebbing;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const fiber_1 = require("@react-three/fiber");
const THREE = __importStar(require("three"));
const sampler_js_1 = require("./sampler.js");
const materials_js_1 = require("./materials.js");
const useMaterialConfig_js_1 = require("./useMaterialConfig.js");
const Webbing_js_1 = require("./Webbing.js");
function patternMap({ image, uv, centered, mipmaps, }) {
    const texture = new THREE.Texture(image);
    texture.generateMipmaps = mipmaps;
    sampler_js_1.TextureConfigurator.applyUV(texture, uv, centered);
    return texture;
}
// The loader owns its source. Every mount owns its material and sampler state.
function PatternWebbing({ mesh, envMap, normalMap, side = THREE.FrontSide, normalRepeat = [5, 5], load, ownsSource = false, place, bindPlacement, begin, onReady, onBound, }) {
    const gl = (0, fiber_1.useThree)((s) => s.gl);
    const invalidate = (0, fiber_1.useThree)((s) => s.invalidate);
    const material = (0, react_1.useMemo)(() => (0, materials_js_1.createDefaultMaterial)(), []);
    const [loaded, setLoaded] = (0, react_1.useState)(null);
    const map = loaded?.map ?? null;
    const [x, y] = normalRepeat;
    const anisotropy = gl.capabilities.getMaxAnisotropy();
    const normal = (0, react_1.useMemo)(() => {
        if (!normalMap)
            return null;
        const copy = normalMap.clone();
        copy.flipY = false;
        copy.wrapS = copy.wrapT = THREE.RepeatWrapping;
        copy.repeat.set(x, y);
        sampler_js_1.TextureConfigurator.configureAnisotropy(copy, anisotropy);
        return copy;
    }, [normalMap, x, y, anisotropy]);
    const onBoundRef = (0, react_1.useRef)(onBound);
    (0, react_1.useEffect)(() => {
        onBoundRef.current = onBound;
    });
    (0, react_1.useEffect)(() => () => normal?.dispose(), [normal]);
    (0, react_1.useEffect)(() => () => material.dispose(), [material]);
    (0, react_1.useEffect)(() => {
        let active = true;
        const abort = new AbortController();
        const finish = begin?.();
        onReady?.(false);
        async function run() {
            try {
                const source = await load(Math.min(gl.capabilities.maxTextureSize, 4096), abort.signal);
                if (!active) {
                    if (ownsSource)
                        source?.dispose();
                    return;
                }
                const next = ownsSource ? source : (source?.clone() ?? null);
                if (next)
                    sampler_js_1.TextureConfigurator.configureAnisotropy(next, anisotropy);
                setLoaded({ map: next });
            }
            catch {
                if (active)
                    setLoaded({ map: null });
            }
            finally {
                finish?.(active);
                if (active)
                    onReady?.(true);
            }
        }
        void run();
        return () => {
            active = false;
            abort.abort();
        };
    }, [gl, anisotropy, load, begin, onReady, ownsSource]);
    (0, react_1.useEffect)(() => () => map?.dispose(), [map]);
    (0, useMaterialConfig_js_1.useMaterialConfig)({ material, envMap, side, normalMap: normal, map });
    // Layout effect: a new map is placed before useMaterialConfig binds it.
    // repeat and offset are uniforms, so this uploads nothing to the GPU.
    (0, react_1.useLayoutEffect)(() => {
        if (!map)
            return;
        if (bindPlacement)
            return bindPlacement(map, invalidate);
        if (!place)
            return;
        place(map);
        invalidate();
    }, [map, place, bindPlacement, invalidate]);
    // Declared after useMaterialConfig so the map is on the material when this runs.
    (0, react_1.useEffect)(() => {
        if (loaded)
            onBoundRef.current?.(loaded.map);
    }, [loaded, place]);
    return (0, jsx_runtime_1.jsx)(Webbing_js_1.Webbing, { mesh: mesh, material: material });
}
//# sourceMappingURL=pattern.js.map