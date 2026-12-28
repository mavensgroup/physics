import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// @ts-expect-error plain JavaScript, shared with its own tests
import { coursesPlugin } from "./scripts/courses.mjs";
// @ts-expect-error plain JavaScript, shared with its own tests
import { questionsPlugin } from "./scripts/questions.mjs";

// Relative base ("./") lets the compiled dist/ folder run from any subpath
// (GitHub Pages /<repo>/, Cloudflare Pages root, or a local campus intranet folder).
export default defineConfig({
  base: "./",
  // Changes with every build, and is added to the addresses of files that keep their names
  define: { __BUILD__: JSON.stringify(Date.now().toString(36)) },
  plugins: [coursesPlugin(), questionsPlugin(), react()],
  server: {
    watch: { ignored: ["**/Courses/*/notes/**"] },
  },
  build: {
    target: "es2022",
    sourcemap: false,
  },
});
