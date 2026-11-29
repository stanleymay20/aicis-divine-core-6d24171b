# AICIS Spatial Lab — local GeoJSON proof of concept v1

Status: controlled, optional, unverified operationally (2026-11-29)
Owners: AICIS repository maintainers
North Star: `docs/AICIS_NORTH_STAR_CONTINUATION_V1.md`

## Decision and inspiration

The user shared a LinkedIn announcement for **GeoLibre** and asked to continue a **GitHub-only** proof of concept, not a Lovable rewrite. The current GeoLibre upstream is at https://github.com/opengeos/GeoLibre and identifies its license as MIT. Its positioning suggests useful browser GIS interaction patterns. This slice **does not copy GeoLibre source code, bundle its repository, use its service, or imply partnership**.

AICIS already uses `maplibre-gl` and Leaflet. Starting a parallel map stack, new GIS backend, provider accounts, or a geospatial warehouse would be premature. Keep the existing operational resilience/Situation/evidence product direction intact.

## Implemented surface

- Route: `/geospatial-lab`, guarded by the existing authenticated `Shell` and explicitly `noindex`.
- Entry point: the existing Analysis Workspace navigation, under **Spatial Lab**.
- Map: MapLibre GL already present in repo. Its v1 style is **plain background and local-only graticule**. No external tile, glyph, terrain, satellite imagery, geocoder, or analytics request from this map component.
- Analyst action: choose a local `.geojson` / `.json` file; JavaScript `File.text()` reads it in that browser tab and does **not upload it**. Geometry enters an in-memory MapLibre GeoJSON source only; Clear or closing the page discards it. It is not written to Supabase.
- Supported shapes: `Point`, `MultiPoint`, `LineString`, `MultiLineString`, `Polygon`, `MultiPolygon`, feature selection, bounding extent, per-type feature counts and fit-to-selection.
- Validation: requires RFC7946 `FeatureCollection`, WGS84 lon/lat pairs, finite/bounded coordinates, closed polygon rings, basic minimum lengths, and all-or-nothing failures. Rejects legacy CRS metadata, geometry collections, empty inputs and unsupported shapes. Upper limits: **1 MB, 250 features, 8,000 positions**. Does not silently sample features out of the evidence.
- Display labels: only a bounded `properties.name` / `properties.label` string is used; arbitrary original GeoJSON properties are **not retained in the displayed feature source**.
- A deliberately labelled optional synthetic example (if used) is geometry demonstration, **not an incident**.

## Truth, privacy and limitations

Local file import and map interpretation **do not validate** a feature's source, ownership, positional accuracy, ring topology, time, regulatory approval, independent corroboration, confidence or causal relationship to a Situation. Polygon intersections and geodetic correctness are **not** assessed. Unsupported data is rejected, not transformed or silently inferred.

No connection exists in v1 from local features to `global_signals`, `canonical_entities`, `Situations`, forecasts or decision tables. No data leaves this component for geocoding or storage; however, the broader authenticated AICIS application may still communicate with its existing backend for normal application functionality. Do not promise full offline operation of the entire application.

Anti-meridian-spanning bounds are warned rather than marketed as precise fit. No satellite imagery, raster datasets, GeoParquet, DuckDB-WASM, GIS analysis SQL, 3D buildings, spatial indexing, or export is shipped yet. Those would need separate quality, performance, privacy, dependency and data-rights review.

## Required verification

`tests/geospatial-local-v1.test.mjs` enforces validation, limits, geometry type support, no implicit data/coordinate substitution and static wiring into protected routes, local map style and noindex SEO. It is a required CI step.

**Repository gates**: strict lint ratchet, typecheck, production build, CI, CodeQL, Authentication Boundary Proof and Security DB Behavioral Proof on exact current SHA. Do not merge before all are green.

**Unverified browser/runtime gates** (separate follow-up): authenticated desktop and iOS/Android WebGL rendering; local valid/invalid files; keyboard-accessible file selection; clearing old layer; map selection and fit; large-file refusal; no map tile/geocoder HTTP requests in network inspection; no PII/geometry persisted to backend; memory under maximum files; route unauthorized behavior; accessibility and contrast. Test in maintained preview against exact deployed SHA. Only then consider wider visibility.

## Future staged opportunities (NOT yet delivered)

1. Governed **export/clear** of analyst annotations without uploading raw files, contingent on consent and disclosure.
2. Dedicated GeoJSON layer overlays from **verified AICIS evidence** behind existing role/RLS and source-identity gates — explicitly separate from user-uploaded unverified layer.
3. Proximity/containment analysis with known CRS and units, independently validated against trusted GIS tools before displaying operational conclusions.
4. Streaming/COG/GeoParquet/DuckDB/3D after independent licensing, CSP, third-party network flows, chunk memory, CPU battery, mobile WebGL, platform cost and security assessment. No broad third-party GIS integration merely for more feature count.

## Continuation steps for coding agents

Read `AGENTS.md`, North Star, this document, and Situation/Spatial existing components before changes. Inspect exact current HEAD and pending dependency PRs. Verify the browser/runtime gates first. No Lovable automation or production deployment from this task. Avoid new persistence/schema/auth/RLS policies. Leave quarantined forecast PR #31 untouched.

The long-term target remains **real source → traceable evidence → governed Situation → human analysis and decisions → resolved outcome**. Spatial Lab is an *optional exploratory lens*, not the source of truth.
