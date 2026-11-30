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
    theme_color: "#071428",
    lang: "pl",
    icons: [
      { src: "/logo-mark.png", sizes: "498x386", type: "image/png", purpose: "any" },
    ],
  };
}
