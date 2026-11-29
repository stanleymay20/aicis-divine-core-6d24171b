/**
 * Local-first GeoJSON inspection contract for AICIS Spatial Lab v1.
 *
 * Descriptive geometry only: importing a file does NOT authenticate its
 * provenance, positional accuracy, topology, or relationship to a Situation.
 * No storage, network access, model inference, or persisted identity.
 */
export const MAX_GEOJSON_BYTES = 1_000_000;
export const MAX_GEOJSON_FEATURES = 250;
export const MAX_GEOJSON_VERTICES = 8_000;

const GEO_TYPES = new Set([
  "Point", "MultiPoint", "LineString", "MultiLineString", "Polygon", "MultiPolygon",
]);

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const limitedLabel = (properties, index) => {
  const name = isObject(properties) ? properties.name ?? properties.label : undefined;
  return typeof name === "string" && name.trim()
    ? name.trim().slice(0, 80)
    : `Local feature ${index + 1}`;
};

export function parseLocalGeoJSON(input) {
  if (!isObject(input) || input.type !== "FeatureCollection" || !Array.isArray(input.features)) {
    throw new Error("Provide an RFC 7946 GeoJSON FeatureCollection");
  }
  if (Object.hasOwn(input, "crs")) {
    throw new Error("Legacy CRS metadata is not accepted; convert coordinates to WGS84 lon/lat first");
  }
  if (input.features.length < 1 || input.features.length > MAX_GEOJSON_FEATURES) {
    throw new Error(`FeatureCollection must contain 1–${MAX_GEOJSON_FEATURES} features`);
  }

  let vertexCount = 0;
  let minLon = Infinity, minLat = Infinity, maxLon = -Infinity, maxLat = -Infinity;
  const typeCounts = {};

  const position = (point) => {
    if (!Array.isArray(point) || point.length !== 2 ||
      !point.every((value) => typeof value === "number" && Number.isFinite(value))) {
      throw new Error("Each position must be exactly [longitude, latitude] with finite numeric values");
    }
    const [lon, lat] = point;
    if (lon < -180 || lon > 180 || lat < -90 || lat > 90) {
      throw new Error("Coordinates are outside WGS84 longitude/latitude bounds");
    }
    vertexCount++;
    if (vertexCount > MAX_GEOJSON_VERTICES) {
      throw new Error(`GeoJSON exceeds ${MAX_GEOJSON_VERTICES} positions`);
    }
    minLon = Math.min(minLon, lon); maxLon = Math.max(maxLon, lon);
    minLat = Math.min(minLat, lat); maxLat = Math.max(maxLat, lat);
    return [lon, lat];
  };

  const line = (positions, minimum, closed) => {
    if (!Array.isArray(positions) || positions.length < minimum) {
      throw new Error(`Line/ring requires at least ${minimum} positions`);
    }
    const points = positions.map(position);
    if (closed && (points[0][0] !== points.at(-1)[0] || points[0][1] !== points.at(-1)[1])) {
      throw new Error("Polygon rings must be explicitly closed");
    }
    return points;
  };

  const polygon = (rings) => {
    if (!Array.isArray(rings) || !rings.length) throw new Error("Polygon requires a nonempty ring array");
    return rings.map((ring) => line(ring, 4, true));
  };

  const features = input.features.map((feature, index) => {
    if (!isObject(feature) || feature.type !== "Feature" || !isObject(feature.geometry)) {
      throw new Error(`Feature ${index + 1} has no supported geometry`);
    }
    const { type, coordinates } = feature.geometry;
    if (!GEO_TYPES.has(type)) {
      throw new Error(`Unsupported geometry type: ${String(type).slice(0, 50)}`);
    }
    let validated;
    switch (type) {
      case "Point":
        validated = position(coordinates); break;
      case "MultiPoint":
        if (!Array.isArray(coordinates) || !coordinates.length) throw new Error("MultiPoint is empty");
        validated = coordinates.map(position); break;
      case "LineString":
        validated = line(coordinates, 2, false); break;
      case "MultiLineString":
        if (!Array.isArray(coordinates) || !coordinates.length) throw new Error("MultiLineString is empty");
        validated = coordinates.map((part) => line(part, 2, false)); break;
      case "Polygon":
        validated = polygon(coordinates); break;
      case "MultiPolygon":
        if (!Array.isArray(coordinates) || !coordinates.length) throw new Error("MultiPolygon is empty");
        validated = coordinates.map(polygon); break;
      default:
        throw new Error("Geometry unsupported");
    }
    typeCounts[type] = (typeCounts[type] ?? 0) + 1;
    return {
      type: "Feature",
      id: index,
      geometry: { type, coordinates: validated },
      // Only a presentation label is carried into the in-memory map source.
      // Original attributes are neither exported nor persisted by this tool.
      properties: { label: limitedLabel(feature.properties, index) },
    };
  });

  return {
    collection: { type: "FeatureCollection", features },
    bbox: [minLon, minLat, maxLon, maxLat],
    featureCount: features.length,
    vertexCount,
    typeCounts,
    crossesDatelinePossibly: maxLon - minLon > 180,
  };
}

export function inspectedFeatureBounds(collection, index) {
  if (!collection || !Array.isArray(collection.features) ||
      !Number.isInteger(index) || index < 0 || index >= collection.features.length) return null;
  const one = parseLocalGeoJSON({ type: "FeatureCollection", features: [collection.features[index]] });
  return one.bbox;
}
