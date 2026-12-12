"use client";

import { useEffect } from "react";

/** Registers the admin-only service worker and drops any leftover site-wide SW. */
export function AdminPwa() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    void (async () => {
      const regs = await navigator.serviceWorker.getRegistrations();
      for (const reg of regs) {
        const script =
          reg.active?.scriptURL || reg.waiting?.scriptURL || reg.installing?.scriptURL || "";
        if (script.endsWith("/admin-sw.js")) continue;
        await reg.unregister();
      }
      // Root script + Service-Worker-Allowed: /admin/ (next.config).
      await navigator.serviceWorker.register("/admin-sw.js", { scope: "/admin/" });
    })().catch(() => undefined);
  }, []);

  return null;
}
