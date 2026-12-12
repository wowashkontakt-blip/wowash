"use client";

import { useEffect } from "react";

/** Clear the old site-wide PWA without touching the admin panel worker. */
export function UnregisterPublicPwa() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    void navigator.serviceWorker.getRegistrations().then((regs) => {
      for (const reg of regs) {
        const script =
          reg.active?.scriptURL || reg.waiting?.scriptURL || reg.installing?.scriptURL || "";
        if (script.endsWith("/admin-sw.js")) continue;
        void reg.unregister();
      }
    });
    if ("caches" in window) {
      void caches.keys().then((keys) => {
        for (const key of keys) {
          if (key.startsWith("wowash-") && !key.startsWith("wowash-admin")) void caches.delete(key);
        }
      });
    }
  }, []);
  return null;
}
