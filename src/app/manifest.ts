import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Jpense — Orientation post-bac",
    short_name: "Jpense",
    description: "Inscriptions, concours, seuils et résultats des écoles post-bac au Maroc.",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f6f3",
    theme_color: "#0d7a5c",
    lang: "fr",
    icons: [{ src: "/icon", sizes: "64x64", type: "image/png" }],
  };
}
