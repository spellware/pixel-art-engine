import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, type Plugin, type ViteDevServer } from "vite";
import type { ServerResponse } from "node:http";

const packageMetadata = JSON.parse(
  readFileSync(resolve(process.cwd(), "package.json"), "utf8"),
) as { version: string };
const packageVersion = packageMetadata.version;

interface PreviewSnapshot {
  filePath: string;
  height:   number;
  html:     string;
  opened:   boolean;
  width:    number;
}

interface ServerSamples {
  renderPreviewHtml: () => Promise<string>;
  runPreviewSprite: () => Promise<PreviewSnapshot>;
}

const sendError = (response: ServerResponse, error: unknown): void => {
  response.statusCode = 500;
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  const message = error instanceof Error
    ? error.message
    : "The preview server failed.";
  response.end(JSON.stringify({ error: message }));
};

const loadSamples = async(
  server: ViteDevServer,
): Promise<ServerSamples> => {
  return await server.ssrLoadModule("/playground/serverSamples.ts") as
    ServerSamples;
};

const previewApiPlugin = (): Plugin => ({
  name: "playground-preview-api",
  configureServer(server) {
    server.middlewares.use("/api/preview-html.html", (_request, response) => {
      void (async() => {
        try {
          const samples = await loadSamples(server);
          const html = await samples.renderPreviewHtml();
          response.setHeader("Content-Type", "text/html; charset=utf-8");
          response.end(html);
        } catch (error) {
          sendError(response, error);
        }
      })();
    });
    server.middlewares.use("/api/preview-file.json", (_request, response) => {
      void (async() => {
        try {
          const samples = await loadSamples(server);
          const snapshot = await samples.runPreviewSprite();
          response.setHeader("Content-Type", "application/json; charset=utf-8");
          response.end(JSON.stringify(snapshot));
        } catch (error) {
          sendError(response, error);
        }
      })();
    });
  },
});

export default defineConfig({
  define: {
    __PACKAGE_VERSION__: JSON.stringify(packageVersion),
  },
  plugins: [ previewApiPlugin() ],
  server: {
    host: true,
    port: 8001,
    strictPort: true,
  },
});
