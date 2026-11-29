import { useEffect, useRef, useState, type ChangeEvent } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { AlertTriangle, FileJson2, Layers, MapPinned, RotateCcw, ShieldCheck } from "lucide-react";
import { AnalysisWorkspaceNav } from "@/components/analysis/AnalysisWorkspaceNav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  MAX_GEOJSON_BYTES, inspectedFeatureBounds, parseLocalGeoJSON,
} from "@/lib/geospatial-local-v1.mjs";

type LocalFeature = {
  type: "Feature";
  id: number;
  geometry: { type: string; coordinates: unknown };
  properties: { label: string };
};
type LocalDataset = {
  fileName: string;
  collection: { type: "FeatureCollection"; features: LocalFeature[] };
  bbox: [number, number, number, number];
  featureCount: number;
  vertexCount: number;
  typeCounts: Record<string, number>;
  crossesDatelinePossibly: boolean;
};

const EMPTY = { type: "FeatureCollection", features: [] } as const;

const graticule = () => {
  const features: Array<{ type: "Feature"; properties: Record<string, never>; geometry: { type: "LineString"; coordinates: number[][] } }> = [];
  for (let lon = -150; lon <= 150; lon += 30) {
    features.push({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [[lon, -80], [lon, 80]] } });
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    features.push({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [[-180, lat], [180, lat]] } });
  }
  return { type: "FeatureCollection" as const, features };
};

function fitMap(map: maplibregl.Map, bounds: [number, number, number, number]) {
  const [west, south, east, north] = bounds;
  const left = west === east ? Math.max(-180, west - 0.1) : west;
  const right = west === east ? Math.min(180, east + 0.1) : east;
  const bottom = south === north ? Math.max(-90, south - 0.1) : south;
  const top = south === north ? Math.min(90, north + 0.1) : north;
  map.fitBounds([[left, bottom], [right, top]], { padding: 48, maxZoom: 10, duration: 0 });
}

export default function GeospatialLab() {
  const holder = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [ready, setReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [dataset, setDataset] = useState<LocalDataset | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    if (!holder.current) return;
    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: holder.current,
        // Intentionally NO raster/vector tiles, glyph URL, terrain provider,
        // geocoding service or third-party requests from the map itself.
        style: {
          version: 8,
          sources: {},
          layers: [{ id: "plain-background", type: "background", paint: { "background-color": "#0b1321" } }],
        },
        center: [0, 15],
        zoom: 1.2,
        attributionControl: false,
        maxZoom: 18,
      });
    } catch {
      setMapError("MapLibre could not start. Check this browser's WebGL support.");
      return;
    }
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.on("load", () => {
      map.addSource("local-graticule", {
        type: "geojson",
        data: graticule() as unknown as Parameters<maplibregl.GeoJSONSource["setData"]>[0],
      });
      map.addLayer({
        id: "local-graticule-lines", source: "local-graticule", type: "line",
        paint: { "line-color": "#516179", "line-opacity": 0.3, "line-width": 1 },
      });
      map.addSource("local-features", {
        type: "geojson",
        data: EMPTY as unknown as Parameters<maplibregl.GeoJSONSource["setData"]>[0],
      });
      map.addLayer({
        id: "local-polygons", type: "fill", source: "local-features",
        filter: ["==", ["geometry-type"], "Polygon"],
        paint: { "fill-color": "#38bdf8", "fill-opacity": 0.3 },
      });
      map.addLayer({
        id: "local-outlines", type: "line", source: "local-features",
        filter: ["==", ["geometry-type"], "Polygon"],
        paint: { "line-color": "#67e8f9", "line-width": 1.7 },
      });
      map.addLayer({
        id: "local-lines", type: "line", source: "local-features",
        filter: ["==", ["geometry-type"], "LineString"],
        paint: { "line-color": "#fbbf24", "line-width": 2.5 },
      });
      map.addLayer({
        id: "local-points", type: "circle", source: "local-features",
        filter: ["==", ["geometry-type"], "Point"],
        paint: {
          "circle-color": "#22d3ee",
          "circle-radius": 6,
          "circle-stroke-width": 1.5,
          "circle-stroke-color": "#e0f2fe",
        },
      });
      for (const layer of ["local-points", "local-lines", "local-polygons"]) {
        map.on("click", layer, (event) => {
          const index = event.features?.[0]?.id;
          if (typeof index === "number") setSelectedIndex(index);
        });
      }
      setReady(true);
    });
    map.on("error", () => {
      setMapError("Map rendering reported an error. File data remains only in this tab.");
    });
    return () => {
      mapRef.current = null;
      map.remove();
    };
  }, []);

  useEffect(() => {
    if (!ready || !mapRef.current) return;
    const source = mapRef.current.getSource("local-features") as maplibregl.GeoJSONSource | undefined;
    if (!source) return;
    source.setData((dataset?.collection ?? EMPTY) as unknown as Parameters<maplibregl.GeoJSONSource["setData"]>[0]);
    if (dataset) fitMap(mapRef.current, dataset.bbox);
  }, [dataset, ready]);

  useEffect(() => {
    if (!ready || selectedIndex === null || !dataset || !mapRef.current) return;
    const bounds = inspectedFeatureBounds(dataset.collection, selectedIndex) as [number, number, number, number] | null;
    if (bounds) fitMap(mapRef.current, bounds);
  }, [dataset, ready, selectedIndex]);

  const openFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    setImporting(true);
    setFileError(null);
    try {
      if (file.size > MAX_GEOJSON_BYTES) {
        throw new Error(`The file is larger than ${(MAX_GEOJSON_BYTES / 1_000_000).toFixed(0)} MB`);
      }
      const raw = await file.text();
      const parsed = parseLocalGeoJSON(JSON.parse(raw)) as LocalDataset;
      setDataset({ ...parsed, fileName: file.name.slice(0, 120) });
      setSelectedIndex(null);
    } catch (error) {
      // Keep the previous valid layer if a new file fails validation.
      setFileError(error instanceof Error ? error.message.slice(0, 200) : "GeoJSON import failed");
    } finally {
      setImporting(false);
    }
  };

  const loadSyntheticExample = () => {
    // Visibly synthetic offshore geometry for browser/visual acceptance.
    // These are NOT sourced events, assets, exposure or evidence.
    const demo = parseLocalGeoJSON({
      type: "FeatureCollection",
      features: [
        { type: "Feature", properties: { name: "Synthetic point" }, geometry: { type: "Point", coordinates: [-27, 8] } },
        { type: "Feature", properties: { name: "Synthetic route" }, geometry: { type: "LineString", coordinates: [[-30, 4], [-25, 8], [-22, 6]] } },
        { type: "Feature", properties: { name: "Synthetic polygon" }, geometry: { type: "Polygon", coordinates: [[[-29, 3], [-27, 3], [-27, 5], [-29, 3]]] } },
      ],
    }) as LocalDataset;
    setDataset({ ...demo, fileName: "Synthetic example — illustration only" });
    setSelectedIndex(null);
    setFileError(null);
  };

  const clear = () => {
    setDataset(null);
    setSelectedIndex(null);
    setFileError(null);
  };

  return (
    <div className="container mx-auto max-w-7xl space-y-4 px-3 py-5 md:px-6">
      <AnalysisWorkspaceNav />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <MapPinned className="h-5 w-5 text-primary" />
            <h1 className="text-xl font-semibold">Spatial Lab</h1>
            <Badge variant="outline">Experimental · local-only</Badge>
          </div>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            Explore analyst-supplied WGS84 GeoJSON geometry in a browser-only map.
            No remote basemap, file upload, geocoder, external GIS API, or database write.
          </p>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_310px]">
        <div className="relative min-h-[440px] overflow-hidden rounded-xl border border-border">
          <div ref={holder} aria-label="Local geospatial visualization" className="h-[490px] w-full" />
          {!dataset && <div className="pointer-events-none absolute bottom-3 left-3 right-3 rounded bg-background/85 p-2 text-xs text-muted-foreground">
            Geographic graticule only. Import a local GeoJSON file to see features. No real-world event evidence is loaded.
          </div>}
          {mapError && <p role="alert" className="absolute left-3 top-3 max-w-xs rounded bg-background/90 p-2 text-xs text-amber-400">{mapError}</p>}
        </div>
        <aside className="space-y-3 rounded-xl border border-border bg-card/50 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold"><FileJson2 className="h-4 w-4" /> Local vector file</div>
          <label htmlFor="spatial-geojson-file" className="block text-xs text-muted-foreground">
            Select GeoJSON FeatureCollection (.geojson or .json, up to 1 MB)
          </label>
          <Input id="spatial-geojson-file" type="file" accept=".geojson,.json,application/geo+json,application/json" onChange={openFile} disabled={importing} aria-label="Import local GeoJSON" />
          <Button size="sm" variant="secondary" className="w-full" onClick={loadSyntheticExample}>Preview synthetic shapes (not evidence)</Button>
          {fileError && <p role="alert" className="flex items-start gap-1 text-xs text-amber-400"><AlertTriangle className="h-4 w-4 shrink-0" /> {fileError}</p>}
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={!dataset} onClick={clear}><RotateCcw className="mr-1 h-3.5 w-3.5" /> Clear</Button>
            <Button size="sm" variant="outline" disabled={!dataset || !mapRef.current} onClick={() => dataset && mapRef.current && fitMap(mapRef.current, dataset.bbox)}>
              <Layers className="mr-1 h-3.5 w-3.5" /> Fit all
            </Button>
          </div>
          {dataset ? (
            <div className="space-y-3 text-xs">
              <p className="break-all font-medium">{dataset.fileName}</p>
              <p className="text-muted-foreground">{dataset.featureCount} feature(s) · {dataset.vertexCount} coordinate positions · unverified input</p>
              <p className="font-mono text-[10px] text-muted-foreground">BBox: {dataset.bbox.map((n) => n.toFixed(3)).join(", ")}</p>
              {dataset.crossesDatelinePossibly && <p className="text-amber-400">Longitude spans more than 180°; global bounds may not fit tightly across the antimeridian.</p>}
              <div className="flex flex-wrap gap-1">
                {Object.entries(dataset.typeCounts).map(([type, count]) => <Badge key={type} variant="secondary">{type}: {count}</Badge>)}
              </div>
              <div>
                <p className="mb-1 font-medium">Inspect a feature</p>
                <div className="max-h-52 space-y-1 overflow-y-auto">
                  {dataset.collection.features.slice(0, 30).map((feature, index) => (
                    <button key={feature.id} type="button" onClick={() => setSelectedIndex(index)}
                      aria-current={selectedIndex === index ? "true" : undefined}
                      className="block w-full truncate rounded border border-border px-2 py-1 text-left hover:bg-muted focus-visible:outline focus-visible:outline-2">
                      {index + 1}. {feature.properties.label} · {feature.geometry.type}
                    </button>
                  ))}
                </div>
                {dataset.featureCount > 30 && <p className="mt-1 text-[10px] text-muted-foreground">First 30 features shown here; all validated geometries appear on the map.</p>}
              </div>
            </div>
          ) : <p className="text-xs text-muted-foreground">No local data loaded.</p>}
          <div className="rounded border border-border/70 bg-background/50 p-3 text-xs leading-relaxed text-muted-foreground">
            <ShieldCheck className="mb-1 h-4 w-4 text-primary" />
            <strong className="text-foreground">Interpretation boundary:</strong> uploaded geometry is user-provided, not verified evidence. No source independence, spatial accuracy, ownership, official status, impact forecast, or Situation linkage is established. Closing or clearing the tab discards this layer.
          </div>
        </aside>
      </div>
    </div>
  );
}
