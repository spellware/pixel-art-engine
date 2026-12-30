import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { defineConfig, type Plugin } from "vite";

const packageMetadata = JSON.parse(
  readFileSync(resolve(process.cwd(), "package.json"), "utf8"),
) as { version: string };
const packageVersion = packageMetadata.version;

interface Sprite {
  height: number;
  pixels: Uint8ClampedArray;
  width:  number;
}

interface PreviewSnapshot {
  filePath: string;
  height:   number;
  html:     string;
  opened:   boolean;
  width:    number;
}

interface ProductionIndex {
  spriteFromRows: (
    rows: Array<string>,
    palette: Record<string, string>,
  ) => Sprite;
}

interface ProductionPreview {
  previewSprite: (
    sprite: Sprite,
    options?: { background?: string; open?: boolean; scale?: number; title?: string },
  ) => Promise<{
    cleanup:  () => Promise<void>;
    filePath: string;
    height:   number;
    opened:   boolean;
    width:    number;
  }>;
  toPreviewHtml: (
    sprite: Sprite,
    options?: { background?: string; scale?: number; title?: string },
  ) => Promise<string>;
}

const heartRows = [
  ".aa.aa.",
  "abaaaaa",
  "aaaaaaa",
  ".aaaaa.",
  "..aaa..",
  "...a...",
];

const staticPreviewAssetsPlugin = (): Plugin => ({
  name: "docs-preview-assets",
  async generateBundle() {
    const productionDirectory = resolve(process.cwd(), "prod");
    const indexModule = await import(
      pathToFileURL(resolve(productionDirectory, "index.js")).href
    ) as ProductionIndex;
    const previewModule = await import(
      pathToFileURL(resolve(productionDirectory, "preview.js")).href
    ) as ProductionPreview;
    const heart = indexModule.spriteFromRows(heartRows, {
      a: "#F2B6D3",
      b: "#FFFFFF",
    });
    const previewOptions = {
      background: "#F5F5F5",
      scale:      8,
      title:      "My heart",
    };
    const html = await previewModule.toPreviewHtml(heart, previewOptions);
    const result = await previewModule.previewSprite(heart, {
      ...previewOptions,
      open: false,
    });
    const snapshotHtml = await readFile(result.filePath, "utf8");
    await result.cleanup();
    const snapshot: PreviewSnapshot = {
      filePath: result.filePath,
      height:   result.height,
      html:     snapshotHtml,
      opened:   result.opened,
      width:    result.width,
    };
    this.emitFile({
      fileName: "api/preview-html.html",
      source:   html,
      type:     "asset",
    });
    this.emitFile({
      fileName: "api/preview-file.json",
      source:   JSON.stringify(snapshot),
      type:     "asset",
    });
  },
});

export default defineConfig({
  base: "/",
  define: {
    __PACKAGE_VERSION__: JSON.stringify(packageVersion),
  },
  build: {
    assetsDir: "assets",
    emptyOutDir: true,
    outDir: resolve(process.cwd(), "site"),
    rollupOptions: {
      input: resolve(process.cwd(), "docs/index.html"),
    },
    target: "es2022",
  },
  plugins: [ staticPreviewAssetsPlugin() ],
  publicDir: resolve(process.cwd(), "docs/public"),
  root: resolve(process.cwd(), "docs"),
});
