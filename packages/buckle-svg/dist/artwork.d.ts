export type EngravingWidthMm = 15 | 20 | 25;
export declare class SvgSizeConverter {
    private static readonly SOURCE_WIDTH_MM;
    private static readonly PX_PER_INCH;
    private static readonly PX_PER_MM;
    private static readonly NUMBER;
    private static readonly NUMBER_PATTERN;
    private static readonly LENGTH;
    private static readonly PX_PER_UNIT;
    private static readonly SVG_ROOT;
    private static readonly ATTRIBUTE;
    static convert(svg: string, targetWidthMm: EngravingWidthMm | 30): string;
    static convertAll(svg: string): Record<EngravingWidthMm, string>;
    private static lengthInPixels;
    private static viewBoxRatio;
}
