"use client";

import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";

import type { MapTown } from "@/lib/content-types";
import { pinColor } from "@/lib/pin-colors";

export function AreaMap({ towns }: { towns: readonly MapTown[] }) {
  const node = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const markers = useRef<import("leaflet").Marker[]>([]);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const host = node.current;
    if (!host || towns.length === 0) return;
    let cancelled = false;

    void import("leaflet").then((leaflet) => {
      if (cancelled || !host) return;
      const L = leaflet.default;
      const map = L.map(host, { scrollWheelZoom: false, zoomControl: true });
      mapRef.current = map;
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);

      markers.current = towns.map((town, index) => {
        const color = pinColor(index);
        const safeName = town.name.replace(/[&<>"']/g, (char) =>
          ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char,
        );
        const crowded = towns.some(
          (other, otherIndex) =>
            otherIndex < index &&
            Math.abs(other.lat - town.lat) < 0.12 &&
            Math.abs(other.lng - town.lng) < 0.12,
        );
        const icon = L.divIcon({
          className: "town-marker",
          html: `<span class="town-pin${crowded ? " is-flip" : ""}" style="--pin:${color}"><b>${index + 1}</b><em>${safeName}</em></span>`,
          iconSize: [176, 36],
          iconAnchor: crowded ? [160, 18] : [16, 18],
        });
        return L.marker([town.lat, town.lng], { icon, title: town.name, zIndexOffset: 100 - index })
          .addTo(map)
          .bindPopup(`<strong>${index + 1}. ${safeName}</strong>`);
      });

      if (towns.length === 1) {
        map.setView([towns[0].lat, towns[0].lng], 11);
      } else {
        map.fitBounds(
          L.latLngBounds(towns.map((town) => [town.lat, town.lng])),
          { padding: [36, 48], maxZoom: 10 },
        );
      }
      window.setTimeout(() => map.invalidateSize(), 80);
    });

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markers.current = [];
    };
  }, [towns]);

  function focus(index: number) {
    const town = towns[index];
    const marker = markers.current[index];
    if (!town || !mapRef.current || !marker) return;
    setActive(index);
    mapRef.current.flyTo([town.lat, town.lng], 11, { duration: 0.6 });
    marker.openPopup();
  }

  return (
    <div>
      <style>{`
        .town-marker { background: none; border: none; }
        .town-pin { display: inline-flex; align-items: center; gap: 6px; }
        .town-pin.is-flip { flex-direction: row-reverse; }
        .town-pin b {
          display: grid; width: 32px; height: 32px; place-items: center;
          border-radius: 999px; background: var(--pin); color: white;
          font: 800 13px/1 system-ui, sans-serif;
          box-shadow: 0 0 0 3px #fff, 0 8px 18px rgba(7, 20, 40, 0.35);
        }
        .town-pin em {
          border-radius: 999px; background: #fff; padding: 4px 8px;
          color: #071428; font: 700 12px/1 system-ui, sans-serif; font-style: normal;
          box-shadow: 0 8px 18px rgba(7, 20, 40, 0.18);
          white-space: nowrap;
        }
        .area-map .leaflet-pane, .area-map .leaflet-top, .area-map .leaflet-bottom { z-index: 1; }
      `}</style>
      <div ref={node} className="area-map h-80 w-full bg-[#e7eef6] lg:h-[26rem]" />
      <ul className="mt-3 flex flex-wrap gap-2">
        {towns.map((town, index) => (
          <li key={`${town.name}-${index}`}>
            <button
              type="button"
              onClick={() => focus(index)}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border px-3 text-sm font-semibold"
              style={{
                borderColor: active === index ? pinColor(index) : "#d7e2ee",
                background: active === index ? "#f8fafc" : "#fff",
              }}
            >
              <span
                className="inline-grid h-6 w-6 place-items-center rounded-full text-xs font-extrabold text-white"
                style={{ background: pinColor(index) }}
              >
                {index + 1}
              </span>
              {town.name}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
