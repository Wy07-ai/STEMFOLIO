import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { viteSingleFile } from "vite-plugin-singlefile";

/** CSP hanya dipasang pada build: server dev Vite membutuhkan skrip inline. */
const csp: Plugin = {
  name: "mipafolio-csp",
  apply: "build",
  transformIndexHtml: () => [
    {
      tag: "meta",
      attrs: {
        "http-equiv": "Content-Security-Policy",
        // style 'unsafe-inline' diperlukan oleh atribut style keluaran KaTeX.
        content:
          "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'",
      },
      injectTo: "head-prepend",
    },
  ],
};

export default defineConfig(({ mode }) => {
  // `vite build --mode preview-file` menghasilkan satu berkas HTML tanpa PWA.
  const single = mode === "preview-file";
  return {
    base: "./",
    build: single ? { outDir: "dist-preview" } : {},
    plugins: [
      react(),
      ...(single ? [viteSingleFile()] : [csp]),
      VitePWA({
        disable: single,
        registerType: "autoUpdate",
        includeAssets: ["icon.svg"],
        manifest: {
          name: "MIPAFolio",
          short_name: "MIPAFolio",
          description:
            "Catatan belajar MIPA langkah demi langkah di kertas folio.",
          lang: "id",
          theme_color: "#efe6d0",
          background_color: "#efe6d0",
          display: "standalone",
          start_url: ".",
          icons: [
            { src: "icon-192.png", sizes: "192x192", type: "image/png" },
            {
              src: "icon-512.png",
              sizes: "512x512",
              type: "image/png",
              purpose: "any maskable",
            },
          ],
        },
        workbox: { globPatterns: ["**/*.{js,css,html,svg,png,woff2}"] },
      }),
    ],
  };
});
