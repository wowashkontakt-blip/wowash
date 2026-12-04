import "server-only";

import boundaries from "@/lib/area-boundaries.json";

export type Ring = [number, number][];

const known = boundaries as unknown as Record<string, Ring>;
const skipKind = new Set(["county", "state", "country", "postcode"]);

export function ringsFor(name: string): Ring[] {
  const target = name.trim().toLocaleLowerCase("pl");
  const key = Object.keys(known).find((item) => item.toLocaleLowerCase("pl") === target);
  const ring = key ? known[key] : undefined;
  return ring && ring.length >= 4 ? [ring] : [];
}

function round(value: number) {
  return Math.round(value * 1e5) / 1e5;
}

function segmentDistance(point: [number, number], start: [number, number], end: [number, number]) {
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  const length = dx * dx + dy * dy;
  if (length === 0) return Math.hypot(point[0] - start[0], point[1] - start[1]);
  const t = Math.max(0, Math.min(1, ((point[0] - start[0]) * dx + (point[1] - start[1]) * dy) / length));
  return Math.hypot(point[0] - (start[0] + t * dx), point[1] - (start[1] + t * dy));
}

function simplify(points: [number, number][], epsilon: number): [number, number][] {
  if (points.length < 3) return points;
  let max = 0;
  let index = 0;
  const end = points.length - 1;
  for (let cursor = 1; cursor < end; cursor += 1) {
    const distance = segmentDistance(points[cursor], points[0], points[end]);
    if (distance > max) {
      max = distance;
      index = cursor;
    }
  }
  if (max <= epsilon) return [points[0], points[end]];
  const left = simplify(points.slice(0, index + 1), epsilon);
  const right = simplify(points.slice(index), epsilon);
  return [...left.slice(0, -1), ...right];
}

function asRing(value: unknown): Ring | null {
  if (!Array.isArray(value)) return null;
  const open = value.length > 1 ? value.slice(0, -1) : value;
  const simplified = simplify(
    open.filter((point): point is [number, number] => Array.isArray(point) && point.length >= 2),
    0.0006,
  );
  const ring: Ring = [];
  for (const [lng, lat] of simplified) {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    if (lat < 48 || lat > 56 || lng < 13 || lng > 25) continue;
    ring.push([round(lat), round(lng)]);
  }
  if (ring.length < 4) return null;
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) ring.push(first);
  return ring;
}

function ringsFromGeometry(geometry: { type?: string; coordinates?: unknown } | undefined): Ring[] {
  if (!geometry?.coordinates || !Array.isArray(geometry.coordinates)) return [];
  const rings: Ring[] = [];
  if (geometry.type === "Polygon") {
    const ring = asRing(geometry.coordinates[0]);
    if (ring) rings.push(ring);
  }
  if (geometry.type === "MultiPolygon") {
    for (const polygon of geometry.coordinates) {
      if (!Array.isArray(polygon)) continue;
      const ring = asRing(polygon[0]);
      if (ring) rings.push(ring);
      if (rings.length >= 3) break;
    }
  }
  return rings;
}

type PlaceRow = {
  lat?: string;
  lon?: string;
  importance?: number;
  addresstype?: string;
  geojson?: { type?: string; coordinates?: unknown };
};

function rank(kind: string | undefined) {
  const order = ["city", "town", "municipality", "village", "administrative", "suburb", "hamlet"];
  const index = order.indexOf(kind ?? "");
  return index === -1 ? order.length : index;
}

export async function lookupPlace(query: string): Promise<{ lat: number; lng: number; rings: Ring[] } | null> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", query);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "5");
  url.searchParams.set("countrycodes", "pl");
  url.searchParams.set("polygon_geojson", "1");
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": "WoWash-site/1.0 (wowashkontakt@gmail.com)",
    },
    cache: "no-store",
  });
  if (!response.ok) return null;
  const rows = (await response.json()) as PlaceRow[];
  const candidates = rows
    .map((row) => {
      const lat = Number(row.lat);
      const lng = Number(row.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
      if (skipKind.has(row.addresstype ?? "")) return null;
      return { lat, lng, rings: ringsFromGeometry(row.geojson), importance: row.importance ?? 0, kind: row.addresstype };
    })
    .filter((row): row is { lat: number; lng: number; rings: Ring[]; importance: number; kind: string | undefined } => row !== null)
    .sort((left, right) => rank(left.kind) - rank(right.kind) || right.importance - left.importance);

  const withShape = candidates.find((row) => row.rings.length > 0);
  const picked = withShape ?? candidates[0];
  if (!picked) return null;
  return { lat: picked.lat, lng: picked.lng, rings: picked.rings };
}
