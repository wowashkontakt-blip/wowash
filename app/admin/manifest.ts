import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/admin",
    name: "Panel WoWash",
    short_name: "Panel",
    description: "Panel WoWash: realizacje, poczta i treść strony.",
    start_url: "/admin",
    scope: "/admin/",
    display: "standalone",
    orientation: "any",
    background_color: "#f3f7fb",
    theme_color: "#071428",
    lang: "pl",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
