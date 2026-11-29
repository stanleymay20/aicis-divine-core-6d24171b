import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  MAX_GEOJSON_BYTES, MAX_GEOJSON_FEATURES, MAX_GEOJSON_VERTICES,
  parseLocalGeoJSON, inspectedFeatureBounds,
} from "../src/lib/geospatial-local-v1.mjs";

const point = (coordinates, properties = { name: "Analyst pin" }) => ({
  type: "Feature", geometry: { type: "Point", coordinates }, properties,
});
const line = (coordinates) => ({
  type: "Feature", geometry: { type: "LineString", coordinates }, properties: {},
});
const polygon = (coordinates) => ({
  type: "Feature", geometry: { type: "Polygon", coordinates }, properties: { label: "Polygon" },
});
const collection = (...features) => ({ type: "FeatureCollection", features });
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("local WGS84 geometry remains descriptive and bounded", () => {
  const validated = parseLocalGeoJSON(collection(
    point([0, 0], { name: "<script>alert(1)</script>", leaked: "not retained" }),
    line([[3, 5], [4, 6]]),
    polygon([[[10, 10], [11, 10], [11, 11], [10, 10]]]),
  ));
  assert.equal(validated.featureCount, 3);
  assert.equal(validated.vertexCount, 7);
  assert.deepEqual(validated.bbox, [0, 0, 11, 11]);
  assert.deepEqual(validated.typeCounts, { Point: 1, LineString: 1, Polygon: 1 });
  assert.deepEqual(Object.keys(validated.collection.features[0].properties), ["label"]);
  assert.deepEqual(inspectedFeatureBounds(validated.collection, 0), [0, 0, 0, 0]);
  assert.equal(inspectedFeatureBounds(validated.collection, 200), null);
  assert.equal(MAX_GEOJSON_BYTES, 1_000_000);
});

test("supports valid multi-geometry without data substitution", () => {
  const validated = parseLocalGeoJSON(collection(
    { type: "Feature", geometry: { type: "MultiPoint", coordinates: [[-5, -4], [-3, -2]] }, properties: null },
    { type: "Feature", geometry: { type: "MultiLineString", coordinates: [[[1, 2], [3, 4]]] }, properties: null },
    { type: "Feature", geometry: { type: "MultiPolygon", coordinates: [[[[10, 10], [11, 10], [11, 11], [10, 10]]]] }, properties: null },
  ));
  assert.equal(validated.featureCount, 3);
  assert.equal(validated.vertexCount, 8);
  assert.equal(validated.collection.features[0].properties.label, "Local feature 1");
});

test("rejects malformed, ambiguous or non-WGS84 geometry without partial acceptance", () => {
  const invalid = [
    null, {}, collection(), collection(point([0, 0], {}), { type: "Feature", geometry: null }),
    collection(point([181, 0])), collection(point([-181, 0])), collection(point([0, 91])),
    collection(point(["0", 0])), collection(point([Infinity, 0])),
    collection(point([0, 0, 12])), collection(point([0])),
    collection(line([[0, 0]])), collection(polygon([[[0, 0], [1, 0], [1, 1]]])),
    collection({ type: "Feature", geometry: { type: "GeometryCollection", geometries: [] }, properties: null }),
    { ...collection(point([0, 0])), crs: { type: "name", properties: { name: "EPSG:3857" } } },
    collection({ type: "Feature", geometry: { type: "MultiPolygon", coordinates: [] }, properties: null }),
  ];
  for (const candidate of invalid) assert.throws(() => parseLocalGeoJSON(candidate));
});

test("feature and vertex limits fail closed instead of sampling away evidence", () => {
  assert.throws(() => parseLocalGeoJSON(collection(...Array(MAX_GEOJSON_FEATURES + 1).fill(point([0, 0])))), /FeatureCollection/);
  const positions = Array.from({ length: MAX_GEOJSON_VERTICES + 1 }, (_, i) => [i / 100, i / 100]);
  assert.throws(() => parseLocalGeoJSON(collection(line(positions))), /positions/);
});

test("antimeridian ambiguity is surfaced rather than hidden", () => {
  const result = parseLocalGeoJSON(collection(line([[170, 15], [-170, 15]])));
  assert.equal(result.crossesDatelinePossibly, true);
});

test("Spatial Lab is opt-in, guarded, locally rendered, and not a production evidence feed", () => {
  const app = read("../src/App.tsx");
  const nav = read("../src/components/analysis/AnalysisWorkspaceNav.tsx");
  const page = read("../src/pages/GeospatialLab.tsx");
  const seo = read("../src/lib/seo/registry.ts");
  const agents = read("../AGENTS.md");
  assert.match(app, /path="\/geospatial-lab" element=\{<Shell><GeospatialLab/);
  assert.match(nav, /Spatial Lab/);
  assert.match(nav, /\/geospatial-lab/);
  assert.match(seo, /"\/geospatial-lab".*noindex: true/);
  assert.match(page, /maplibre-gl/);
  assert.match(page, /importing/);
  assert.match(page, /file\.size > MAX_GEOJSON_BYTES/);
  assert.match(page, /parseLocalGeoJSON\(JSON\.parse\(raw\)\)/);
  assert.match(page, /sources: \{\}/);
  assert.match(page, /map\.remove\(\)/);
  assert.doesNotMatch(page, /https?:\/\//);
  assert.doesNotMatch(page, /supabase|\.insert\(|\.upsert\(|\.upload\(|fetch\(/);
  assert.match(agents, /GEOSPATIAL_LAB_LOCAL_V1/);
});
