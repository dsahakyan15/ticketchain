import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { loadEnv, type Plugin } from "vite";
import { fileURLToPath, pathToFileURL, URL } from "node:url";
import { resolve } from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";

type Runtime = {
  middleware(req: IncomingMessage, res: ServerResponse, next: () => void): void;
  close(): Promise<void>;
};
function studioApi(mode: string): Plugin {
  const env = { ...loadEnv(mode, process.cwd(), ""), ...process.env };
  return {
    name: "ticketchain-studio-api",
    configureServer(server) {
      let runtime: Promise<Runtime> | undefined;
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith("/api/studio/")) return next();
        runtime ??= server
          .ssrLoadModule("/server/runtime.ts")
          .then((module) => module.createStudioRuntime(env))
          .catch((error) => {
            runtime = undefined;
            throw error;
          });
        void runtime.then((r) => r.middleware(req, res, next), next);
      });
      server.httpServer?.once("close", () => {
        void runtime?.then((r) => r.close());
      });
    },
    async configurePreviewServer(server) {
      const file = pathToFileURL(resolve("dist-server/runtime.js")).href;
      const { createStudioRuntime } = await import(/* @vite-ignore */ file);
      const runtime: Runtime = createStudioRuntime(env);
      server.middlewares.use(runtime.middleware);
      server.httpServer.once("close", () => {
        void runtime.close();
      });
    },
  };
}
export default defineConfig(({ mode }) => ({
  plugins: mode === "demo" ? [react()] : [react(), studioApi(mode)],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  build: { copyPublicDir: !process.argv.includes("--ssr") },
  test: { environment: "node" },
}));
