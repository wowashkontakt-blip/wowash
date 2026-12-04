"use client";

import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";

import type { MapRing, MapTown } from "@/lib/content-types";
import { pinColor } from "@/lib/pin-colors";

type Shape = {
  color: import("leaflet").Polygon;
  halo: import("leaflet").Polygon;
  label: import("leaflet").Marker;
  leader: import("leaflet").Polyline;
  rings: MapRing[];
};

type Box = { left: number; top: number; right: number; bottom: number };

function shapesOf(town: MapTown): MapRing[] {
  const value = town.rings;
  if (!Array.isArray(value) || value.length === 0) return [];
  const first = value[0];
  if (typeof first === "number") return [];
  if (Array.isArray(first) && typeof first[0] === "number") return [value as unknown as MapRing];
  return value as MapRing[];
}

function ringArea(ring: MapRing) {
  let minLat = 90;
  let maxLat = -90;
  let minLng = 180;
  let maxLng = -180;
  for (const [lat, lng] of ring) {
    minLat = Math.min(minLat, lat);
    maxLat = Math.max(maxLat, lat);
    minLng = Math.min(minLng, lng);
    maxLng = Math.max(maxLng, lng);
  }
  return { minLat, maxLat, minLng, maxLng, size: (maxLat - minLat) * (maxLng - minLng) };
}

function inside(lat: number, lng: number, ring: MapRing) {
  let hit = false;
  for (let cursor = 0, previous = ring.length - 1; cursor < ring.length; previous = cursor, cursor += 1) {
    const latCurrent = ring[cursor][0];
    const lngCurrent = ring[cursor][1];
    const latPrevious = ring[previous][0];
    const lngPrevious = ring[previous][1];
    const crosses =
      latCurrent > lat !== latPrevious > lat &&
      lng < ((lngPrevious - lngCurrent) * (lat - latCurrent)) / (latPrevious - latCurrent) + lngCurrent;
    if (crosses) hit = !hit;
  }
  return hit;
}

function nearestPoint(ring: MapRing, lat: number, lng: number): [number, number] {
  let best = ring[0];
  let bestScore = Number.POSITIVE_INFINITY;
  for (const point of ring) {
    const score = (point[0] - lat) ** 2 + (point[1] - lng) ** 2;
    if (score < bestScore) {
      best = point;
      bestScore = score;
    }
  }
  return best;
}

function latLngRings(rings: readonly MapRing[]) {
  return rings.map((ring) => ring.map(([lat, lng]) => [lat, lng] as [number, number]));
}

function drawStroke(element: SVGPathElement | null, reduce: boolean) {
  if (!element || reduce) return;
  const length = element.getTotalLength();
  if (!Number.isFinite(length) || length <= 0) return;
  element.style.transition = "none";
  element.style.strokeDasharray = `${length}`;
  element.style.strokeDashoffset = `${length}`;
  window.setTimeout(() => {
    element.style.transition = "stroke-dashoffset 1.15s cubic-bezier(.22,.8,.3,1)";
    element.style.strokeDashoffset = "0";
  }, 30);
}

export function AreaMap({ towns }: { towns: readonly MapTown[] }) {
  const node = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const shapes = useRef<(Shape | null)[]>([]);
  const focusRef = useRef<(index: number) => void>(() => undefined);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    focusRef.current = focus;
  });

  useEffect(() => {
    const host = node.current;
    if (!host || towns.length === 0) return;
    let cancelled = false;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    void import("leaflet").then((leaflet) => {
      if (cancelled || !host) return;
      const L = leaflet.default;
      const map = L.map(host, { scrollWheelZoom: false, zoomControl: true });
      mapRef.current = map;
      // Town names live on our chips. This basemap has roads and land, without a second set of place names.
      L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager_nolabels/{z}/{x}/{y}{r}.png", {
        subdomains: "abcd",
        maxZoom: 20,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
      }).addTo(map);

      const bounds: [number, number][] = [];
      const nextShapes: (Shape | null)[] = towns.map(() => null);
      const drawOrder = towns
        .map((town, index) => ({ town, index, rings: shapesOf(town), size: shapesOf(town)[0] ? ringArea(shapesOf(town)[0]).size : 0 }))
        .filter((item) => item.rings.length > 0)
        .sort((left, right) => right.size - left.size);

      drawOrder.forEach((item, drawIndex) => {
        const rings = latLngRings(item.rings);
        const color = pinColor(item.index);
        const halo = L.polygon(rings, {
          color: "#ffffff",
          weight: 6,
          opacity: 0.95,
          fillOpacity: 0,
          interactive: false,
        }).addTo(map);
        const shape = L.polygon(rings, {
          color,
          weight: 2.4,
          opacity: 1,
          fillColor: color,
          fillOpacity: 0.28,
        }).addTo(map);
        const safeName = item.town.name.replace(/[&<>"']/g, (char) =>
          ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char,
        );
        const label = L.marker([item.town.lat, item.town.lng], {
          interactive: false,
          keyboard: false,
          icon: L.divIcon({
            className: "area-label-icon",
            html: `<span class="area-name" style="--ink:${color};--delay:${drawIndex * 80}ms">${safeName}</span>`,
            iconSize: [24, 24],
            iconAnchor: [12, 12],
          }),
        }).addTo(map);
        const leader = L.polyline([], {
          color,
          weight: 1.5,
          opacity: 0.8,
          interactive: false,
        }).addTo(map);
        shape.on("click", () => focusRef.current(item.index));
        nextShapes[item.index] = { color: shape, halo, label, leader, rings: item.rings };
        for (const ring of rings) bounds.push(...ring);
        const delay = reduce ? 0 : drawIndex * 140;
        window.setTimeout(() => {
          if (cancelled) return;
          drawStroke(shape.getElement() as SVGPathElement | null, reduce);
          drawStroke(halo.getElement() as SVGPathElement | null, reduce);
        }, delay);
      });

      shapes.current = nextShapes;
      const place = () => {
        if (cancelled) return;
        map.invalidateSize();
        if (bounds.length > 1) {
          const side = Math.min(84, Math.round(map.getSize().x * 0.18));
          map.fitBounds(bounds, {
            paddingTopLeft: [side, 28],
            paddingBottomRight: [side, 32],
            maxZoom: 11,
            animate: false,
          });
        }
        layoutLabels(map, nextShapes);
      };
      window.requestAnimationFrame(place);
      map.on("zoomend", () => layoutLabels(map, nextShapes));
      map.on("resize", place);
    });

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      shapes.current = [];
    };
  }, [towns]);

  function focus(index: number) {
    const shape = shapes.current[index];
    if (!shape || !mapRef.current) return;
    setActive(index);
    shapes.current.forEach((item, itemIndex) => {
      if (!item) return;
      const on = itemIndex === index;
      item.color.setStyle({ weight: on ? 3.6 : 2.2, fillOpacity: on ? 0.42 : 0.12 });
      item.halo.setStyle({ weight: on ? 7 : 5 });
      item.label.getElement()?.querySelector(".area-name")?.classList.toggle("is-active", on);
      item.leader.setStyle({ weight: on ? 2.5 : 1.5, opacity: on ? 1 : 0.55 });
      if (on) {
        item.halo.bringToFront();
        item.color.bringToFront();
        item.leader.bringToFront();
        item.label.setZIndexOffset(1000);
      }
    });
    mapRef.current.fitBounds(shape.color.getBounds(), {
      paddingTopLeft: [72, 36],
      paddingBottomRight: [72, 40],
      maxZoom: 12,
      animate: true,
    });
  }

  return (
    <div>
      <div ref={node} className="area-map h-[22rem] w-full bg-[#e7eef6] sm:h-96 lg:h-[30rem]" role="img" aria-label="Mapa granic miejscowości" />
      <ul className="mt-3 flex flex-wrap gap-2">
        {towns.map((town, index) => (
          <li key={`${town.name}-${index}`}>
            <button
              type="button"
              onClick={() => focus(index)}
              aria-pressed={active === index}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border px-3 text-sm font-semibold"
              style={{
                borderColor: active === index ? pinColor(index) : "#d7e2ee",
                background: active === index ? "#f8fafc" : "#fff",
              }}
            >
              <span className="h-3 w-3 rounded-sm" style={{ background: pinColor(index) }} aria-hidden />
              {town.name}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function overlaps(left: Box, right: Box) {
  return left.left < right.right && left.right > right.left && left.top < right.bottom && left.bottom > right.top;
}

function pointInRings(map: import("leaflet").Map, x: number, y: number, rings: MapRing[]) {
  const point = map.containerPointToLatLng([x, y]);
  return rings.some((ring) => inside(point.lat, point.lng, ring));
}

function boxHitsShapes(map: import("leaflet").Map, box: Box, rings: MapRing[]) {
  const pad = 6;
  const left = box.left - pad;
  const top = box.top - pad;
  const right = box.right + pad;
  const bottom = box.bottom + pad;
  const columns = Math.max(2, Math.ceil((right - left) / 10));
  const rows = Math.max(2, Math.ceil((bottom - top) / 8));
  for (let row = 0; row <= rows; row += 1) {
    for (let column = 0; column <= columns; column += 1) {
      const x = left + ((right - left) * column) / columns;
      const y = top + ((bottom - top) * row) / rows;
      if (pointInRings(map, x, y, rings)) return true;
    }
  }
  return false;
}

function outsideDistance(
  map: import("leaflet").Map,
  origin: import("leaflet").Point,
  direction: { x: number; y: number },
  rings: MapRing[],
) {
  for (let distance = 0; distance <= 280; distance += 4) {
    if (!pointInRings(map, origin.x + direction.x * distance, origin.y + direction.y * distance, rings)) return distance;
  }
  return null;
}

function boxAt(
  origin: import("leaflet").Point,
  direction: { x: number; y: number },
  distance: number,
  width: number,
  height: number,
): Box {
  const centerX = origin.x + direction.x * distance;
  const centerY = origin.y + direction.y * distance;
  return {
    left: centerX - width / 2,
    top: centerY - height / 2,
    right: centerX + width / 2,
    bottom: centerY + height / 2,
  };
}

function layoutLabels(map: import("leaflet").Map, shapes: (Shape | null)[]) {
  const size = map.getSize();
  const rings = shapes.flatMap((shape) => shape?.rings ?? []);
  const reserved: Box[] = [
    { left: 0, top: 0, right: 46, bottom: 78 },
    { left: size.x - 210, top: size.y - 28, right: size.x, bottom: size.y },
  ];
  const placed: Box[] = [];
  const entries = shapes.flatMap((shape) => {
    if (!shape) return [];
    const element = shape.label.getElement()?.querySelector(".area-name");
    if (!(element instanceof HTMLElement)) return [];
    const bounds = shape.color.getBounds();
    const northWest = map.latLngToContainerPoint(bounds.getNorthWest());
    const southEast = map.latLngToContainerPoint(bounds.getSouthEast());
    const left = Math.min(northWest.x, southEast.x);
    const right = Math.max(northWest.x, southEast.x);
    const top = Math.min(northWest.y, southEast.y);
    const bottom = Math.max(northWest.y, southEast.y);
    return [
      {
        shape,
        element,
        width: element.offsetWidth || 108,
        height: element.offsetHeight || 30,
        area: (right - left) * (bottom - top),
        origin: map.latLngToContainerPoint(bounds.getCenter()),
      },
    ];
  });

  const angles = Array.from({ length: 24 }, (_, index) => (Math.PI * 2 * index) / 24);

  for (const entry of entries.sort((left, right) => left.area - right.area)) {
    let chosen: Box | null = null;
    let chosenDistance = Number.POSITIVE_INFINITY;

    for (const angle of angles) {
      const direction = { x: Math.cos(angle), y: Math.sin(angle) };
      const exit = outsideDistance(map, entry.origin, direction, entry.shape.rings);
      if (exit === null) continue;
      const reach = (entry.width / 2) * Math.abs(direction.x) + (entry.height / 2) * Math.abs(direction.y);
      for (const gap of [14, 26, 42, 62]) {
        const distance = exit + gap + reach;
        const box = boxAt(entry.origin, direction, distance, entry.width, entry.height);
        const onMap = box.left >= 4 && box.right <= size.x - 4 && box.top >= 4 && box.bottom <= size.y - 4;
        if (!onMap) continue;
        if (placed.some((other) => overlaps(box, other)) || reserved.some((other) => overlaps(box, other))) continue;
        if (boxHitsShapes(map, box, rings)) continue;
        if (distance < chosenDistance) {
          chosen = box;
          chosenDistance = distance;
        }
        break;
      }
    }

    const box = chosen ?? clearFallback(map, entry, size, placed, reserved, rings);
    placed.push(box);
    const center = map.containerPointToLatLng([(box.left + box.right) / 2, (box.top + box.bottom) / 2]);
    entry.shape.label.setLatLng(center);
    entry.element.style.transform = "translate(-50%, -50%)";
    entry.element.classList.add("is-placed");

    const ring = entry.shape.rings[0];
    if (!ring) continue;
    const anchorPoint = {
      x: Math.max(box.left, Math.min(entry.origin.x, box.right)),
      y: Math.max(box.top, Math.min(entry.origin.y, box.bottom)),
    };
    const anchor = map.containerPointToLatLng([anchorPoint.x, anchorPoint.y]);
    const tip = nearestPoint(ring, anchor.lat, anchor.lng);
    const tipPoint = map.latLngToContainerPoint(tip);
    if (Math.hypot(tipPoint.x - anchorPoint.x, tipPoint.y - anchorPoint.y) > 52) {
      entry.shape.leader.setLatLngs([]);
      continue;
    }
    entry.shape.leader.setLatLngs([
      [anchor.lat, anchor.lng],
      tip,
    ]);
  }
}

function clearFallback(
  map: import("leaflet").Map,
  entry: { origin: import("leaflet").Point; width: number; height: number },
  size: import("leaflet").Point,
  placed: Box[],
  reserved: Box[],
  rings: MapRing[],
) {
  let best: Box | null = null;
  let bestHits = Number.POSITIVE_INFINITY;
  const step = 16;
  for (let top = 4; top <= size.y - entry.height - 4; top += step) {
    for (let left = 4; left <= size.x - entry.width - 4; left += step) {
      const box: Box = { left, top, right: left + entry.width, bottom: top + entry.height };
      if (placed.some((other) => overlaps(box, other)) || reserved.some((other) => overlaps(box, other))) continue;
      if (boxHitsShapes(map, box, rings)) continue;
      const dx = (box.left + box.right) / 2 - entry.origin.x;
      const dy = (box.top + box.bottom) / 2 - entry.origin.y;
      const score = dx * dx + dy * dy;
      if (score < bestHits) {
        best = box;
        bestHits = score;
      }
    }
  }
  if (best) return best;
  const left = Math.max(4, Math.min(size.x - entry.width - 4, entry.origin.x + 16));
  const top = Math.max(4, Math.min(size.y - entry.height - 4, entry.origin.y - entry.height / 2));
  return { left, top, right: left + entry.width, bottom: top + entry.height };
}
