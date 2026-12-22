export interface SizeEntry {
    size: string;
    translateX?: number;
    translateY?: number;
    scale?: number;
}
export declare class EndUserSizes {
    private static normalizeSizeToken;
    private static canonicalizeSize;
    private static findLegacyPreferredSizeMatch;
    static parseSizeEntries(dataX: string | null | undefined, productKey?: string): SizeEntry[];
    static parseCollarSizeEntries(dataX: string | null | undefined): SizeEntry[];
    static parseBandanaSizeEntries(dataX: string | null | undefined): SizeEntry[];
    static parseHarnessSizeEntries(dataX: string | null | undefined): SizeEntry[];
    static resolveLegacyBandanaEntry(entries: SizeEntry[], currentSize: string): SizeEntry;
    static resolveLegacyHarnessEntry(entries: SizeEntry[], currentSize: string): SizeEntry;
    static resolveClampedSizeEntry(entries: SizeEntry[], currentSize: string): SizeEntry;
}
