"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

import type { MapTown } from "@/lib/content-types";

export function AreaMap({ towns }: { towns: readonly MapTown[] }) {
  const node = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = node.current;
    if (!host || towns.length === 0) return;
    let map: import("leaflet").Map | null = null;
    let cancelled = false;

    void import("leaflet").then((leaflet) => {
      if (cancelled || !host) return;
      const L = leaflet.default;
      map = L.map(host, { scrollWheelZoom: false });
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      for (const town of towns) {
        L.circleMarker([town.lat, town.lng], {
          radius: 8,
          color: "#1e3a8a",
          weight: 2,
          fillColor: "#38bdf8",
          fillOpacity: 0.95,
        })
          .addTo(map)
          .bindPopup(town.name);
      }
      if (towns.length === 1) {
        map.setView([towns[0].lat, towns[0].lng], 11);
      } else {
        map.fitBounds(
          L.latLngBounds(towns.map((town) => [town.lat, town.lng])),
          { padding: [28, 28] },
        );
      }
    });

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [towns]);

  return (
    <>
      <style>{".area-map .leaflet-pane,.area-map .leaflet-top,.area-map .leaflet-bottom{z-index:1}"}</style>
      <div ref={node} className="area-map h-72 w-full bg-[#eef3f8] lg:h-80" />
    </>
  );
}
