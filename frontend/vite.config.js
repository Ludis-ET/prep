import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { handleApi } from "../backend/server/api.mjs";

const localApi = () => ({
  name: "oa-local-api",
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      if (req.url && req.url.startsWith("/api/")) {
        await handleApi(req, res);
        return;
      }
      next();
    });
  },
});

export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  plugins: [react(), localApi()],
  server: { host: "127.0.0.1", port: 5177 },
  build: { chunkSizeWarningLimit: 2000 },
});
