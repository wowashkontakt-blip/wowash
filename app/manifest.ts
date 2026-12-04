import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "WoWash — mycie ciśnieniowe",
    short_name: "WoWash",
    description: "Mycie ciśnieniowe kostki i elewacji, Konin i okolice.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f3f7fb",
    theme_color: "#f3f7fb",
    lang: "pl",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
