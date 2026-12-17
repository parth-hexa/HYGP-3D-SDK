# Releases

## v0.1.3 - 2026-12-17

- Moved End User hardware, harness materials, stitching, decals, webbing and texture generation into the SDK. Added Designer scene and sampler helpers.
- Shared engraving slots and dimensions across Fabric and Lambda. Added an optional Fabric entry and Node-safe WebP layout helpers.
- Removed superseded app components and converters. Existing crop and preview switches retain their defaults.

## v0.1.2 ? 2026-12-17

First coordinated SDK tag. The four private packages use the same release number.

- Extracted End User's canvas settings, mesh lists, webbing and hardware materials, UV configuration, camera poses and WebP capture. Added the optional assembled-collar scene and isolated WebGPU factory.
- Shared the grid, crop, portal placement, Designer strip, size fallbacks and browser rasterization. Added a scoped asset cache with leases, invalidation and disposal.
- Shared Lambda's SVG preview, buckle dimensions and proportional artwork resizing. Added a restricted browser parser.
- Added strict TypeScript builds, npm archives, integration checks and regression tests. See [decisions and open gates](docs/10-decisions.md) before enabling new preview behavior.
