# Buckle SVG and engraving

## Two independent dimension systems

| Requested artwork width | For a 30 × 12 mm source | Requirement |
| --- | --- | --- |
| 15 mm | 15 × 6 mm | proportional |
| 20 mm | 20 × 8 mm | proportional |
| 25 mm | 25 × 10 mm | proportional |
| 30 mm | 30 × 12 mm | original upload in P, explicit validated output for production |

| L preview size | Physical engraving area in mm | SVG viewBox at 200 units/mm |
| --- | --- | --- |
| XS | 14 × 11 | 2800 × 2200 |
| SM, MN | 16 × 13 | 3200 × 2600 |
| MW, LG | 19 × 16 | 3800 × 3200 |
| XL, XXL | 20 × 21 | 4000 × 4200 |

No mapping between these tables is assumed. Width is a template target, size is a product code. Obtain approved data if production needs an engraving area within each template.

## Public surface

```ts
type WidthMm = 15 | 20 | 25 | 30
type Artwork = { svg: string; widthMm: WidthMm; heightMm: number }
type Line = { index: 1 | 2 | 3 | 4; text: string; fontId?: string }
type Engraving = { product: Product; size: string; lines: Line[]; defaultFontId: string }
type Profile = 'lambda-svg-v1' | 'lambda-webp-v1' | 'end-user-v1'
```

Use parseArtwork(xml, parser, mode) → validated document, resizeArtwork(document, width) → Artwork, generateArtworkSet(document) → Record<WidthMm, Artwork>, layoutEngraving(input, profile, metrics) → Layout or null and serializeEngraving(layout, fontPolicy) → SVG string. Layout includes physical bounds, viewBox, transform, resolved font identities, active indices, baselines, sizes and clipping boxes. Keep parser and metrics injectable so Node and browser exercise identical pure logic. No dynamic network access from the serializer.

## Artwork algorithm

1. Apply byte, element/depth and path complexity limits. Parse XML with DTD and external entity resolution disabled. Require SVG namespace and root, reject malformed documents, scripts, events, external references, foreignObject, unsafe CSS and recursive references. Define an approved allowlist for local gradients, clipping and use references. Reject unsupported content visibly. Never insert untrusted XML as live HTML. Preserve the original only after validation.
2. P compatibility mode follows prepareEngravingUpload. With viewBox present, derive proportions from it, ignoring root width and height for derived variants. Without viewBox, port SvgSizeConverter's unit conversions, 30 mm tolerance and rejection cases. Preserve existing viewBox origin and paths. Synthesize viewBox from source pixel bounds if absent. Keep decimal precision and never round a variant before deriving another.
3. For target t set width to t mm and height to t × sourceHeight / sourceWidth mm. Preserve aspect, transforms, stroke semantics and definitions. Produce all four from one source or fail atomically. P stores original bytes at url and only 15/20/25 under variantUrls, keeping old records readable. Never persist transient object URLs.
4. Production mode requires authoritative dimensions or an approved template ID with known units. Reject conflicting physical dimensions, unsupported fonts, external links and unapproved geometry. Export a normalized 30 mm file even if P's original lacks physical units. Use stable filenames, deterministic serialization and a manifest of width, height, source hash, profile version and output hashes. Verify physical output using the real importer. Do not silently stretch a file to a different engraving area.

## Text and font algorithm

- Snapshot L generateEngravingSvg and extractLines/renderLineCanvas separately. Preserve up to four indexed lines, trimming, blank suppression, per-line font and default selection, line weighting, spacing, margins, fit and rotation from each source. Empty input returns null. The SVG path defaults to Roboto and SM and maps CAT_COLLAR SM → XS, LG → SM. Verify WebP mapping independently. Preserve each path's unknown-size behavior in legacy adapters. New production profiles reject unknown sizes.
- First extract the existing weighted text estimation for lambda-svg-v1. Keep Sharp measurement/composition and its 180° output rotation in L during parity work. Record whether each consumer rotates again. One transform owner per profile. A WebP inside an SVG wrapper is a raster preview. It cannot serve as production vector artwork.
- For E compare Fabric's mesh-sized canvas, font loading, line transforms and orientation to a rasterized SDK SVG at the same dimensions. Use the E profile only after matching. Keep Fabric for unrelated editing until the dependency graph proves it removable.
- Resolve approved font IDs to immutable bytes via host loader. Include digest, face index, weight and style in metrics keys. Preserve L alias handling. Escape XML text and attribute values. Test Unicode, combining marks and missing glyphs. Preview fallback must be visible and traceable. Production fails on missing fonts or glyphs. If outlines are required, validate shaping, embedding rights and path output with production before choosing an optional converter.
- Keep L's order input mapping, Sharp, temporary files, S3, Redis, queue, batch deduplication and URLs in L. Introduce a versioned cache namespace before any output changes. Compare old and new outputs in shadow without writing over current objects. Preserve order table response fields and null semantics.

## Production release evidence

Obtain a signed-off sample for each width, supported XML features, physical tolerance, orientation, line spacing, minimum stroke, color rules, required text representation and source-to-product mapping. Record machine/importer version and reviewer. This gate blocks production enablement only. It does not block browser resizing or Lambda compatibility work.
