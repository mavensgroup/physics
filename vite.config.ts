import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Relative base ("./") lets the compiled dist/ folder run from any subpath
// (GitHub Pages /<repo>/, Cloudflare Pages root, or a local campus intranet folder).
export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    target: "es2022",
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          katex: ["katex"],
        },
      },
    },
  },
});
