import { existsSync } from "node:fs";
import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

// `npm run preview` answers page addresses the way Vercel does: the prerendered page, or the fallback.
const previewLikeVercel: Plugin = {
  name: "preview-like-vercel",
  configurePreviewServer(server) {
    server.middlewares.use((req, _res, next) => {
      // React Router starts this same server during the build to render the pages.
      if (process.env.IS_RR_BUILD_REQUEST === "yes") return next();
      const path = new URL(req.url ?? "/", "http://localhost").pathname.replace(/\/$/, "");
      if (!path.includes(".")) {
        req.url = existsSync(`build/client${path}/index.html`) ? `${path}/index.html` : "/__spa-fallback.html";
      }
      next();
    });
  },
};

export default defineConfig({
  plugins: [tailwindcss(), !process.env.VITEST && reactRouter(), previewLikeVercel],
  resolve: { tsconfigPaths: true },
  test: { include: ["app/**/*.test.ts"] },
});
