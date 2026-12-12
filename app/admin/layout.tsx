import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { AdminPwa } from "@/components/admin/admin-pwa";

export const metadata: Metadata = {
  title: "Panel WoWash",
  applicationName: "Panel WoWash",
  manifest: "/admin/manifest.webmanifest",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Panel WoWash", statusBarStyle: "default" },
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icon-192.png", sizes: "192x192" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#071428",
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-surface">
      <AdminPwa />
      {children}
    </div>
  );
}
