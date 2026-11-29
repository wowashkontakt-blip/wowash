"use client";

import { useEffect } from "react";

export function TrafficBeacon() {
  useEffect(() => {
    const path = window.location.pathname || "/";
    const stamp = String(performance.timeOrigin);
    const key = `wowash-pv:${path}:${stamp}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    const body = JSON.stringify({ path });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
      return;
    }
    void fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    });
  }, []);

  return null;
}
