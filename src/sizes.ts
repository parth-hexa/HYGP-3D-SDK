export interface SizeEntry {
  size: string;
  translateX?: number;
  translateY?: number;
  scale?: number;
}

export class EndUserSizes {
  private static normalizeSizeToken(value: string | null | undefined): string {
    return String(value ?? '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');
  }

  private static canonicalizeSize(value: string | null | undefined): string {
    const normalized = this.normalizeSizeToken(value);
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

  private static findLegacyPreferredSizeMatch(
    entries: SizeEntry[],
    currentSize: string,
  ): SizeEntry | undefined {
    const currentCanonical = this.canonicalizeSize(currentSize);
    const preferredTokens = [this.normalizeSizeToken(currentSize)];

    for (const token of preferredTokens) {
      const match = entries.find(
        (entry) => this.normalizeSizeToken(entry.size) === token,
      );
      if (match) return match;
    }

    return entries.find(
      (entry) => this.canonicalizeSize(entry.size) === currentCanonical,
    );
  }

  public static parseSizeEntries(
    dataX: string | null | undefined,
    productKey?: string,
  ): SizeEntry[] {
    if (!dataX) return [];
    try {
      const parsed = JSON.parse(dataX);

      if (Array.isArray(parsed)) return parsed as SizeEntry[];

      if (parsed && typeof parsed === 'object') {
        const source = parsed as Record<string, unknown>;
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
          if (Array.isArray(source[key])) return source[key] as SizeEntry[];
        }
      }
    } catch {
      return [];
    }
    return [];
  }

  public static parseCollarSizeEntries(
    dataX: string | null | undefined,
  ): SizeEntry[] {
    if (!dataX) return [];
    try {
      const parsed = JSON.parse(dataX);
      if (Array.isArray(parsed)) return parsed as SizeEntry[];
      if (
        parsed &&
        typeof parsed === 'object' &&
        Array.isArray((parsed as Record<string, unknown>).collar)
      ) {
        return (parsed as Record<string, unknown>).collar as SizeEntry[];
      }
    } catch {
      return [];
    }
    return [];
  }

  public static parseBandanaSizeEntries(
    dataX: string | null | undefined,
  ): SizeEntry[] {
    if (!dataX) return [];
    try {
      const parsed = JSON.parse(dataX);
      if (Array.isArray(parsed)) return parsed as SizeEntry[];
      if (!parsed || typeof parsed !== 'object') return [];
      const source = parsed as Record<string, unknown>;
      if (Array.isArray(source.bandana)) {
        return source.bandana as SizeEntry[];
      }
      if (Array.isArray(source.collar)) {
        return source.collar as SizeEntry[];
      }
    } catch {
      return [];
    }
    return [];
  }

  public static parseHarnessSizeEntries(
    dataX: string | null | undefined,
  ): SizeEntry[] {
    if (!dataX) return [];
    try {
      const parsed = JSON.parse(dataX);
      if (Array.isArray(parsed)) {
        if (parsed.length > 0 && Array.isArray(parsed[0])) {
          return parsed[0] as SizeEntry[];
        }
        return parsed as SizeEntry[];
      }
      if (!parsed || typeof parsed !== 'object') return [];
      const source = parsed as Record<string, unknown>;
      if (Array.isArray(source.harness)) {
        return source.harness as SizeEntry[];
      }
      if (Array.isArray(source['0'])) {
        return source['0'] as SizeEntry[];
      }
    } catch {
      return [];
    }
    return [];
  }

  public static resolveLegacyBandanaEntry(
    entries: SizeEntry[],
    currentSize: string,
  ): SizeEntry {
    const mediumNarrowCanonical = this.canonicalizeSize('Medium Narrow');
    const found = this.findLegacyPreferredSizeMatch(entries, currentSize) ??
      entries.find(
        (e) => this.canonicalizeSize(e.size) === mediumNarrowCanonical,
      ) ??
      entries.find(
        (e) =>
          this.normalizeSizeToken(e.size) ===
          this.normalizeSizeToken('Medium Narrow'),
      ) ?? {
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

  public static resolveLegacyHarnessEntry(
    entries: SizeEntry[],
    currentSize: string,
  ): SizeEntry {
    const mediumNarrowCanonical = this.canonicalizeSize('Medium Narrow');
    const found = this.findLegacyPreferredSizeMatch(entries, currentSize) ??
      entries.find(
        (e) => this.canonicalizeSize(e.size) === mediumNarrowCanonical,
      ) ??
      entries.find(
        (e) =>
          this.normalizeSizeToken(e.size) ===
          this.normalizeSizeToken('Medium Narrow'),
      ) ?? {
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

  public static resolveClampedSizeEntry(
    entries: SizeEntry[],
    currentSize: string,
  ): SizeEntry {
    const currentCanonical = this.canonicalizeSize(currentSize);
    const found = entries.find(
      (e) => this.canonicalizeSize(e.size) === currentCanonical,
    ) ??
      entries.find(
        (e) =>
          this.normalizeSizeToken(e.size) ===
          this.normalizeSizeToken(currentSize),
      ) ?? {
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
