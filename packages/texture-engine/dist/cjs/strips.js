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
exports.createStripCache = createStripCache;
const index_js_1 = require("./index.js");
function createStripCache(resolveUrl) {
    const STRIP_CACHE_LIMIT = 80;
    const stripUrlCache = new Map();
    const stripInflight = new Map();
    const renderedStripUrls = new Set();
    function patternStripCacheKey(imageUrl, placement) {
        return [
            imageUrl,
            placement.scale.toFixed(6),
            placement.translateX.toFixed(6),
            placement.translateY.toFixed(6),
        ].join('|');
    }
    /** Sync cache hit so rows can paint a prior strip without a full-tile flash. */
    function peekCachedCollarPatternStrip(imageUrl, placement) {
        return stripUrlCache.get(patternStripCacheKey(imageUrl, placement)) ?? null;
    }
    function rememberStripUrl(key, url) {
        if (stripUrlCache.has(key)) {
            stripUrlCache.delete(key);
        }
        stripUrlCache.set(key, url);
        while (stripUrlCache.size > STRIP_CACHE_LIMIT) {
            const oldest = stripUrlCache.keys().next().value;
            if (!oldest)
                break;
            const expired = stripUrlCache.get(oldest);
            stripUrlCache.delete(oldest);
            if (expired?.startsWith('blob:'))
                URL.revokeObjectURL(expired);
        }
    }
    function canvasToBlob(canvas) {
        return new Promise((resolve, reject) => {
            canvas.toBlob((blob) => {
                if (blob)
                    resolve(blob);
                else
                    reject(new Error('Canvas produced an empty image'));
            }, 'image/webp', 0.8);
        });
    }
    const PATTERN_IMAGE_FETCH_TIMEOUT_MS = 8_000;
    const MAX_CONCURRENT_FETCHES = 4;
    const MAX_CONCURRENT_STRIPS = 2;
    let activeFetches = 0;
    const waitingFetches = [];
    let activeStrips = 0;
    const waitingStrips = [];
    const patternImageFetchInflight = new Map();
    function withFetchSlot(job) {
        return new Promise((resolve, reject) => {
            const run = () => {
                activeFetches += 1;
                job()
                    .then(resolve, reject)
                    .finally(() => {
                    activeFetches -= 1;
                    waitingFetches.shift()?.();
                });
            };
            if (activeFetches < MAX_CONCURRENT_FETCHES)
                run();
            else
                waitingFetches.push(run);
        });
    }
    async function fetchPatternImageBlob(imageUrl) {
        const existing = patternImageFetchInflight.get(imageUrl);
        if (existing)
            return existing;
        const task = withFetchSlot(async () => {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), PATTERN_IMAGE_FETCH_TIMEOUT_MS);
            try {
                const requestUrl = resolveUrl(imageUrl);
                const response = await fetch(requestUrl, { signal: controller.signal });
                if (!response.ok) {
                    throw new Error('Failed to load pattern image');
                }
                return await response.blob();
            }
            finally {
                clearTimeout(timeout);
            }
        });
        patternImageFetchInflight.set(imageUrl, task);
        return task.finally(() => {
            patternImageFetchInflight.delete(imageUrl);
        });
    }
    /** Yields to the browser so decode + canvas work never blocks input or scrolling. */
    function nextIdle() {
        return new Promise((resolve) => {
            if (typeof requestIdleCallback === 'function') {
                requestIdleCallback(() => resolve(), { timeout: 300 });
            }
            else {
                setTimeout(resolve, 0);
            }
        });
    }
    /**
     * Strips draw a 3x3 canvas and encode WebP on the main thread. Rows used to start all at
     * once; two at a time, each after an idle gap, keeps scrolling and clicks responsive.
     */
    function withStripSlot(job) {
        return new Promise((resolve, reject) => {
            const run = () => {
                activeStrips += 1;
                nextIdle()
                    .then(job)
                    .then(resolve, reject)
                    .finally(() => {
                    activeStrips -= 1;
                    waitingStrips.shift()?.();
                });
            };
            if (activeStrips < MAX_CONCURRENT_STRIPS)
                run();
            else
                waitingStrips.push(run);
        });
    }
    /** Returns null when an existing webbing strip can be displayed as-is. */
    function renderCollarPatternStrip(imageUrl, placement) {
        // Two Move Y units are one whole tile and leave the same crop in the grid.
        const stripMoveY = placement.translateY % 2;
        if (renderedStripUrls.has(imageUrl) && stripMoveY === 0) {
            return Promise.resolve(null);
        }
        const key = patternStripCacheKey(imageUrl, placement);
        const cached = stripUrlCache.get(key);
        if (cached) {
            stripUrlCache.delete(key);
            stripUrlCache.set(key, cached);
            return Promise.resolve(cached);
        }
        const pending = stripInflight.get(key);
        if (pending)
            return pending;
        const task = (async () => {
            const blob = await fetchPatternImageBlob(imageUrl);
            return withStripSlot(async () => {
                const bitmap = await createImageBitmap(blob);
                try {
                    const isRenderedStrip = (0, index_js_1.isRenderedWebbingStrip)(bitmap.width, bitmap.height);
                    if (isRenderedStrip) {
                        renderedStripUrls.add(imageUrl);
                        if (stripMoveY === 0)
                            return null;
                    }
                    // Wide strips already have their sizing. Wrap Move Y inside a crop
                    // of the same height so the neighboring repeat fills the exposed edge.
                    const cropPlacement = isRenderedStrip
                        ? { ...index_js_1.DEFAULT_PATTERN_STRIP_PLACEMENT, translateY: stripMoveY }
                        : placement;
                    const { drawCollarStrip } = await Promise.resolve().then(() => __importStar(require('./browser.js')));
                    const canvas = drawCollarStrip(bitmap, cropPlacement);
                    const stripBlob = await canvasToBlob(canvas);
                    const url = URL.createObjectURL(stripBlob);
                    rememberStripUrl(key, url);
                    return url;
                }
                finally {
                    bitmap.close();
                }
            });
        })();
        stripInflight.set(key, task);
        return task.finally(() => {
            stripInflight.delete(key);
        });
    }
    /** Clears in-flight queues between Vitest cases. Not for production use. */
    function resetPatternStripQueuesForTests() {
        activeFetches = 0;
        waitingFetches.length = 0;
        activeStrips = 0;
        waitingStrips.length = 0;
        patternImageFetchInflight.clear();
        stripInflight.clear();
    }
    return { patternStripCacheKey, peekCachedCollarPatternStrip, renderCollarPatternStrip, resetPatternStripQueuesForTests };
}
//# sourceMappingURL=strips.js.map