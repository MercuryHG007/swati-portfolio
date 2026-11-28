import type { MetadataRoute } from "next";

// Lets visitors add the site to their home screen. The icons are upscaled from the 128px default icon, so a
// higher-resolution square logo in public/icons/ will look sharper.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Swati Garg — Paintings",
    short_name: "Swati Garg",
    description: "Paintings by Swati Garg.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
