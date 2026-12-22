"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EndUserSizes = void 0;
class EndUserSizes {
    static normalizeSizeToken(value) {
        return String(value ?? '')
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, '');
    }
    static canonicalizeSize(value) {
        const normalized = this.normalizeSizeToken(value);
        const lookup = {
            EXTRALARGE: 'XLARGE',
            EXTRASMALL: 'EXTRA_SMALL',
            LARGE: 'LARGE',
            LG: 'LARGE',
            MD: 'MEDIUM',
            MEDIUM: 'MEDIUM',
            MEDIUMNARROW: 'MEDIUM_NARROW',
            MEDIUMWIDE: 'MEDIUM_WIDE',
            MN: 'MEDIUM_NARROW',
            MW: 'MEDIUM_WIDE',
            SM: 'SMALL',
            SMALL: 'SMALL',
            XL: 'XLARGE',
            XLARGE: 'XLARGE',
            XS: 'EXTRA_SMALL',
            XSMALL: 'EXTRA_SMALL',
            XXL: 'XXLARGE',
            XXLARGE: 'XXLARGE',
        };
        return lookup[normalized] ?? normalized;
    }
    static findLegacyPreferredSizeMatch(entries, currentSize) {
        const currentCanonical = this.canonicalizeSize(currentSize);
        const preferredTokens = [this.normalizeSizeToken(currentSize)];
        for (const token of preferredTokens) {
            const match = entries.find((entry) => this.normalizeSizeToken(entry.size) === token);
            if (match)
                return match;
        }
        return entries.find((entry) => this.canonicalizeSize(entry.size) === currentCanonical);
    }
    static parseSizeEntries(dataX, productKey) {
        if (!dataX)
            return [];
        try {
            const parsed = JSON.parse(dataX);
            if (Array.isArray(parsed))
                return parsed;
            if (parsed && typeof parsed === 'object') {
                const source = parsed;
                const keysToTry = productKey
                    ? [
                        productKey,
                        productKey.toLowerCase(),
                        productKey.toUpperCase(),
                        productKey.replaceAll('_', ''),
                        productKey.toLowerCase().replaceAll('_', ''),
                        productKey.toLowerCase().replaceAll('_', '-'),
                        productKey.toLowerCase().replaceAll('_', ' '),
                        'collar',
                    ]
                    : ['collar'];
                for (const key of keysToTry) {
                    if (Array.isArray(source[key]))
                        return source[key];
                }
            }
        }
        catch {
            return [];
        }
        return [];
    }
    static parseCollarSizeEntries(dataX) {
        if (!dataX)
            return [];
        try {
            const parsed = JSON.parse(dataX);
            if (Array.isArray(parsed))
                return parsed;
            if (parsed &&
                typeof parsed === 'object' &&
                Array.isArray(parsed.collar)) {
                return parsed.collar;
            }
        }
        catch {
            return [];
        }
        return [];
    }
    static parseBandanaSizeEntries(dataX) {
        if (!dataX)
            return [];
        try {
            const parsed = JSON.parse(dataX);
            if (Array.isArray(parsed))
                return parsed;
            if (!parsed || typeof parsed !== 'object')
                return [];
            const source = parsed;
            if (Array.isArray(source.bandana)) {
                return source.bandana;
            }
            if (Array.isArray(source.collar)) {
                return source.collar;
            }
        }
        catch {
            return [];
        }
        return [];
    }
    static parseHarnessSizeEntries(dataX) {
        if (!dataX)
            return [];
        try {
            const parsed = JSON.parse(dataX);
            if (Array.isArray(parsed)) {
                if (parsed.length > 0 && Array.isArray(parsed[0])) {
                    return parsed[0];
                }
                return parsed;
            }
            if (!parsed || typeof parsed !== 'object')
                return [];
            const source = parsed;
            if (Array.isArray(source.harness)) {
                return source.harness;
            }
            if (Array.isArray(source['0'])) {
                return source['0'];
            }
        }
        catch {
            return [];
        }
        return [];
    }
    static resolveLegacyBandanaEntry(entries, currentSize) {
        const mediumNarrowCanonical = this.canonicalizeSize('Medium Narrow');
        const found = this.findLegacyPreferredSizeMatch(entries, currentSize) ??
            entries.find((e) => this.canonicalizeSize(e.size) === mediumNarrowCanonical) ??
            entries.find((e) => this.normalizeSizeToken(e.size) ===
                this.normalizeSizeToken('Medium Narrow')) ?? {
            scale: 1,
            size: currentSize,
            translateX: 0,
            translateY: 0,
        };
        return {
            ...found,
            scale: Math.min(Math.max(found.scale ?? 1, 0.01), 2),
            translateX: found.translateX ?? 0,
            translateY: found.translateY ?? 0,
        };
    }
    static resolveLegacyHarnessEntry(entries, currentSize) {
        const mediumNarrowCanonical = this.canonicalizeSize('Medium Narrow');
        const found = this.findLegacyPreferredSizeMatch(entries, currentSize) ??
            entries.find((e) => this.canonicalizeSize(e.size) === mediumNarrowCanonical) ??
            entries.find((e) => this.normalizeSizeToken(e.size) ===
                this.normalizeSizeToken('Medium Narrow')) ?? {
            scale: 1,
            size: currentSize,
            translateX: 0,
            translateY: 0,
        };
        return {
            ...found,
            scale: Math.min(Math.max(found.scale ?? 1, 0.01), 2),
            translateX: found.translateX ?? 0,
            translateY: found.translateY ?? 0,
        };
    }
    static resolveClampedSizeEntry(entries, currentSize) {
        const currentCanonical = this.canonicalizeSize(currentSize);
        const found = entries.find((e) => this.canonicalizeSize(e.size) === currentCanonical) ??
            entries.find((e) => this.normalizeSizeToken(e.size) ===
                this.normalizeSizeToken(currentSize)) ?? {
            scale: 1,
            size: currentSize,
            translateX: 0,
            translateY: 0,
        };
        return {
            ...found,
            scale: Math.min(Math.max(found.scale ?? 1, 0.01), 2),
        };
    }
}
exports.EndUserSizes = EndUserSizes;
//# sourceMappingURL=sizes.js.map