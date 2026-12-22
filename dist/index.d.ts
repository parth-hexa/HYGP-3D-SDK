export type Source = {
    url: string;
    version?: string;
};
export type Lease<T> = {
    value: T;
    release(): void;
};
export declare class AssetCache<T> {
    private load;
    private destroy;
    private estimate;
    private budget;
    private maxEntries;
    private entries;
    private live;
    private closed;
    constructor(load: (source: Source, signal: AbortSignal) => Promise<T>, destroy: (value: T) => void, estimate: (value: T) => number, budget?: number, maxEntries?: number);
    private retire;
    private trim;
    acquire(source: Source, signal?: AbortSignal, load?: (source: Source, signal: AbortSignal) => Promise<T>): Promise<Lease<T>>;
    clearCache(filter?: Partial<Source>): void;
    dispose(): void;
    stats(): {
        pending: number;
        leases: number;
        estimatedBytes: number;
        entries: number;
    };
}
