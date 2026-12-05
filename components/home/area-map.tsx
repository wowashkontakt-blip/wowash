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
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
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
          weight: 2.6,
          opacity: 1,
          fillColor: color,
          fillOpacity: 0.22,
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
          const narrow = map.getSize().x < 640;
          const side = narrow ? 18 : Math.min(128, Math.round(map.getSize().x * 0.1));
          const vertical = narrow ? 18 : 40;
          map.fitBounds(bounds, {
            paddingTopLeft: [side, vertical],
            paddingBottomRight: [side, vertical],
            maxZoom: narrow ? 10 : 11,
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
      item.color.setStyle({ weight: on ? 3.6 : 2.4, fillOpacity: on ? 0.4 : 0.16 });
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
    <div className="mt-8 min-w-0">
      <div className="rounded-[1.5rem] border border-line bg-white p-2 shadow-[0_18px_40px_-28px_rgba(15,23,42,0.35)] sm:p-3">
        <div ref={node} className="area-map h-[26rem] w-full bg-[#e7eef6] sm:h-[32rem] lg:h-[38rem]" role="img" aria-label="Mapa granic miejscowości" />
      </div>
      <ul className="mt-4 flex flex-wrap gap-2">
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

function indexRings(shapes: (Shape | null)[]) {
  return shapes.flatMap((shape) => {
    if (!shape) return [];
    return shape.rings.map((ring) => ({ ring, ...ringArea(ring) }));
  });
}

function boxHitsIndexed(
  map: import("leaflet").Map,
  box: Box,
  indexed: Array<{ ring: MapRing; minLat: number; maxLat: number; minLng: number; maxLng: number }>,
) {
  const samples: Array<[number, number]> = [
    [(box.left + box.right) / 2, (box.top + box.bottom) / 2],
    [box.left + 6, box.top + 6],
    [box.right - 6, box.top + 6],
    [box.left + 6, box.bottom - 6],
    [box.right - 6, box.bottom - 6],
  ];
  return samples.some(([x, y]) => {
    const point = map.containerPointToLatLng([x, y]);
    return indexed.some((item) => {
      if (point.lat < item.minLat || point.lat > item.maxLat || point.lng < item.minLng || point.lng > item.maxLng) return false;
      return inside(point.lat, point.lng, item.ring);
    });
  });
}

function outsideDistance(
  map: import("leaflet").Map,
  origin: import("leaflet").Point,
  direction: { x: number; y: number },
  rings: MapRing[],
) {
  for (let distance = 0; distance <= 160; distance += 8) {
    const point = map.containerPointToLatLng([origin.x + direction.x * distance, origin.y + direction.y * distance]);
    if (!rings.some((ring) => inside(point.lat, point.lng, ring))) return distance;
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
  const indexed = indexRings(shapes);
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

  if (size.x < 640) {
    for (const entry of entries) {
      entry.shape.label.setLatLng(entry.shape.color.getBounds().getCenter());
      entry.element.classList.remove("is-placed");
      entry.shape.leader.setLatLngs([]);
    }
    return;
  }

  const angles = Array.from({ length: 16 }, (_, index) => (Math.PI * 2 * index) / 16);

  for (const entry of entries.sort((left, right) => left.area - right.area)) {
    let chosen: Box | null = null;
    let chosenDistance = Number.POSITIVE_INFINITY;
    let beside: Box | null = null;
    let besideDistance = Number.POSITIVE_INFINITY;

    for (const angle of angles) {
      const direction = { x: Math.cos(angle), y: Math.sin(angle) };
      const exit = outsideDistance(map, entry.origin, direction, entry.shape.rings);
      if (exit === null) continue;
      const reach = (entry.width / 2) * Math.abs(direction.x) + (entry.height / 2) * Math.abs(direction.y);
      let distance = exit + 12 + reach;
      const limit = distance + 140;
      let box = boxAt(entry.origin, direction, distance, entry.width, entry.height);
      const fits = (candidate: Box) =>
        candidate.left >= 6 &&
        candidate.right <= size.x - 6 &&
        candidate.top >= 6 &&
        candidate.bottom <= size.y - 6 &&
        !placed.some((other) => overlaps(candidate, other)) &&
        !reserved.some((other) => overlaps(candidate, other));

      if (fits(box) && distance < besideDistance) {
        beside = box;
        besideDistance = distance;
      }

      let steps = 0;
      while (steps < 8 && distance <= limit && (!fits(box) || boxHitsIndexed(map, box, indexed))) {
        distance += 18;
        box = boxAt(entry.origin, direction, distance, entry.width, entry.height);
        steps += 1;
      }
      if (distance > limit || !fits(box) || boxHitsIndexed(map, box, indexed)) continue;
      if (distance < chosenDistance) {
        chosen = box;
        chosenDistance = distance;
      }
    }

    const box = chosen ?? beside ?? {
      left: Math.max(6, Math.min(size.x - entry.width - 6, entry.origin.x + 16)),
      top: Math.max(6, Math.min(size.y - entry.height - 6, entry.origin.y - entry.height / 2)),
      right: 0,
      bottom: 0,
    };
    if (!chosen && !beside) {
      box.right = box.left + entry.width;
      box.bottom = box.top + entry.height;
    }
    placed.push({ left: box.left - 4, top: box.top - 4, right: box.right + 4, bottom: box.bottom + 4 });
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
    if (Math.hypot(tipPoint.x - anchorPoint.x, tipPoint.y - anchorPoint.y) > 78) {
      entry.shape.leader.setLatLngs([]);
      continue;
    }
    entry.shape.leader.setLatLngs([
      [anchor.lat, anchor.lng],
      tip,
    ]);
  }
}

