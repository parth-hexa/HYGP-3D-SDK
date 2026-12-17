export type PatternStripPlacement = {
  scale: number;
  translateX: number;
  translateY: number;
};

export type PatternStripCrop = {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
};

export type PatternScaleDataXKey = 'collar' | 'harness' | 'bandana';

/** Designer default when a size has no `dataX` row (`getMatchingPatternScaleItem`). */
export const DEFAULT_PATTERN_STRIP_PLACEMENT: PatternStripPlacement = {
  scale: 1,
  translateX: 0,
  translateY: 0,
};

const IDENTITY_EPSILON = 1e-4;

/** Wider than this is already the webbing strip, not the square pattern tile. */
const RENDERED_STRIP_ASPECT = 2.5;

/** True when the file is already the horizontal webbing strip (for example 1600×72). */
export function isRenderedWebbingStrip(width: number, height: number): boolean {
  return width > 0 && height > 0 && width / height >= RENDERED_STRIP_ASPECT;
}

/**
 * Same product-type → `dataX` key mapping as designer `ProductStore.getMatchingPatternScaleItem`.
 * Harness / bandana use their arrays; every other type (collar, leash, martingale, …) uses `collar`.
 */
export function patternScaleDataXKey(
  productType: string | null | undefined,
): PatternScaleDataXKey {
  const name = String(productType ?? '')
    .toLowerCase()
    .trim();
  if (name.includes('bandana')) return 'bandana';
  if (name.includes('harness')) return 'harness';
  return 'collar';
}

function finiteNumber(value: unknown, fallback: number): number {
  const parsed =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim()
        ? Number(value)
        : Number.NaN;
  return Number.isFinite(parsed) ? parsed : fallback;
}

/** Same size tokens the designer uses when matching `dataX` rows. */
export function canonicalizePatternSize(
  value: string | null | undefined,
): string {
  const normalized = String(value ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');

  const lookup: Record<string, string> = {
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

export function orderPatternSizeLabel(order: {
  size?: string | null;
  sizePrefix?: string | null;
}): string {
  return order.size?.trim() || order.sizePrefix?.trim() || '';
}

export function parsePatternDataX(
  value: unknown,
): Record<string, unknown> | unknown[] | null {
  let current = value;
  for (let depth = 0; depth < 2 && typeof current === 'string'; depth += 1) {
    const trimmed = current.trim();
    if (!trimmed) return null;
    try {
      current = JSON.parse(trimmed) as unknown;
    } catch {
      return null;
    }
  }
  if (Array.isArray(current)) return current;
  if (current && typeof current === 'object') {
    return current as Record<string, unknown>;
  }
  return null;
}

function readScaleItem(value: unknown): {
  size: string;
  scale: number;
  translateX: number;
  translateY: number;
} | null {
  if (!value || typeof value !== 'object') return null;
  const item = value as Record<string, unknown>;
  const size = typeof item.size === 'string' ? item.size : '';
  return {
    scale: finiteNumber(item.scale, 1),
    size,
    translateX: finiteNumber(item.translateX, 0),
    translateY: finiteNumber(item.translateY, 0),
  };
}

function scaleItems(
  dataX: Record<string, unknown> | unknown[],
  productType?: string | null,
): ReturnType<typeof readScaleItem>[] {
  const source = Array.isArray(dataX)
    ? dataX
    : (() => {
        const key = patternScaleDataXKey(productType);
        const arr = dataX[key];
        return Array.isArray(arr) ? arr : [];
      })();
  return source.map(readScaleItem).filter((item) => item !== null);
}

export function isIdentityStripPlacement(
  placement: PatternStripPlacement,
): boolean {
  return (
    Math.abs(placement.scale - 1) < IDENTITY_EPSILON &&
    Math.abs(placement.translateX) < IDENTITY_EPSILON &&
    Math.abs(placement.translateY) < IDENTITY_EPSILON
  );
}

/**
 * Pattern placement for this size and product type, matching designer
 * `getMatchingPatternScaleItem` (including identity and missing-row defaults).
 * `null` only when size or `dataX` cannot be used — callers then show the raw URL
 * (typically an already-rendered strip).
 */
export function resolveCollarStripPlacement(
  dataX: unknown,
  size: string | null | undefined,
  productType?: string | null,
): PatternStripPlacement | null {
  const parsed = parsePatternDataX(dataX);
  const sizeKey = canonicalizePatternSize(size);
  if (!parsed || !sizeKey) return null;

  const match = scaleItems(parsed, productType).find(
    (item) => item && canonicalizePatternSize(item.size) === sizeKey,
  );
  if (!match) {
    return { ...DEFAULT_PATTERN_STRIP_PLACEMENT };
  }

  return {
    scale: match.scale > 0 ? match.scale : 1,
    translateX: match.translateX,
    translateY: match.translateY,
  };
}

