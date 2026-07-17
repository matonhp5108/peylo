import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Peylo — Money skills for real life",
    short_name: "Peylo",
    description: "Build practical financial confidence with short daily lessons.",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f7f2",
    theme_color: "#4f8a32",
    orientation: "portrait-primary",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
