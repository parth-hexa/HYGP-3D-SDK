export interface BuckleDimension {
  widthMm: number;
  heightMm: number;
  viewBoxW: number;
  viewBoxH: number;
}

export const BUCKLE_DIMENSIONS: Record<string, BuckleDimension> = {
  XS: { widthMm: 14.0, heightMm: 11.0, viewBoxW: 2800, viewBoxH: 2200 },
  SM: { widthMm: 16.0, heightMm: 13.0, viewBoxW: 3200, viewBoxH: 2600 },
  MN: { widthMm: 16.0, heightMm: 13.0, viewBoxW: 3200, viewBoxH: 2600 },
  MW: { widthMm: 19.0, heightMm: 16.0, viewBoxW: 3800, viewBoxH: 3200 },
  LG: { widthMm: 19.0, heightMm: 16.0, viewBoxW: 3800, viewBoxH: 3200 },
  XL: { widthMm: 20.0, heightMm: 21.0, viewBoxW: 4000, viewBoxH: 4200 },
  XXL: { widthMm: 20.0, heightMm: 21.0, viewBoxW: 4000, viewBoxH: 4200 },
};
