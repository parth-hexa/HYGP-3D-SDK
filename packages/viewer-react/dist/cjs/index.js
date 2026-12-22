"use strict";
'use client';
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
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductViewer = ProductViewer;
const jsx_runtime_1 = require("react/jsx-runtime");
const fiber_1 = require("@react-three/fiber");
const three_1 = require("three");
__exportStar(require("./materials.js"), exports);
__exportStar(require("./sampler.js"), exports);
__exportStar(require("./capture.js"), exports);
__exportStar(require("./MetalObj.js"), exports);
__exportStar(require("./Webbing.js"), exports);
__exportStar(require("./useMaterialConfig.js"), exports);
// Keep host scene children inside their original Fiber root and context bridge.
function ProductViewer({ profile = 'end-user', ...props }) {
    return ((0, jsx_runtime_1.jsx)(fiber_1.Canvas, { ...props, gl: {
            antialias: true,
            outputColorSpace: three_1.SRGBColorSpace,
            toneMapping: three_1.LinearToneMapping,
            toneMappingExposure: 1.2,
            preserveDrawingBuffer: true,
            ...(profile === 'leash' ? { alpha: true } : {}),
        } }));
}
__exportStar(require("./profiles.js"), exports);
__exportStar(require("./BreakAwayObj.js"), exports);
__exportStar(require("./hardware.js"), exports);
__exportStar(require("./engraving.js"), exports);
__exportStar(require("./text.js"), exports);
__exportStar(require("./stitches.js"), exports);
__exportStar(require("./pattern.js"), exports);
__exportStar(require("./harness.js"), exports);
//# sourceMappingURL=index.js.map