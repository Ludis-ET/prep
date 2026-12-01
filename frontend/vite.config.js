import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_API = path.resolve(HERE, "../backend/server/api.mjs");

const localApi = () => ({
  name: "oa-local-api",
  async configureServer(server) {
    if (!existsSync(LOCAL_API)) return;
    const { handleApi } = await import(LOCAL_API);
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
  root: HERE,
  plugins: [react(), localApi()],
  server: { host: "127.0.0.1", port: 5177 },
  build: { chunkSizeWarningLimit: 2000 },
});
