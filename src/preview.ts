/**
 * @file Node helpers that write a sprite preview to HTML and open it.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseColour } from "./colour.js";
import { encodeImage } from "./encode.js";
import { launchPreviewFile } from "./previewCommand.js";
import { compositeOverBackground, renderSprite } from "./render.js";
import { spriteFromRgba } from "./sprite.js";
import type {
  PreviewHtmlOptions,
  PreviewResult,
  PreviewSpriteOptions,
  Sprite,
} from "./types/index.js";

interface PreviewDocument {
  height: number;
  html:   string;
  width:  number;
}

const defaultPreviewTitle = "Pixel art preview";

/**
 * Escapes characters that have a special meaning in HTML.
 * @param text - The text to escape.
 * @returns The safe HTML text.
 */
const escapeHtml = (text: string): string => {
  return text.
    replaceAll("&", "&amp;").
    replaceAll("<", "&lt;").
    replaceAll(">", "&gt;").
    replaceAll("\"", "&quot;").
    replaceAll("'", "&#39;");
};

/**
 * Builds the preview document and its rendered dimensions.
 * @param sprite - The artwork to draw in the preview document.
 * @param options - Settings for the preview document.
 * @param options.background - A colour to place behind transparent pixels.
 * @param options.scale - How many image pixels each sprite pixel covers.
 * @param options.title - The title shown in the browser tab and caption.
 * @returns The HTML document and rendered dimensions.
 */
const createPreviewDocument = async(
  sprite: Sprite,
  options?: PreviewHtmlOptions,
): Promise<PreviewDocument> => {
  const rendered = renderSprite(sprite, options);
  const image = options?.background === undefined
    ? rendered
    : compositeOverBackground(rendered, parseColour(options.background));
  const encoded = await encodeImage(spriteFromRgba(image), { format: "png" });
  const title = escapeHtml(options?.title ?? defaultPreviewTitle);
  const base64 = Buffer.from(encoded.data).toString("base64");
  const height = String(encoded.height);
  const width = String(encoded.width);
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
:root { color-scheme: dark; }
body { align-items: center; background: #1f1a2e; display: grid; font-family: system-ui, sans-serif; justify-items: center; margin: 0; min-height: 100vh; }
figure { margin: 0; padding: 24px; text-align: center; }
img { display: block; height: auto; image-rendering: pixelated; margin: 0 auto; max-height: 80vh; max-width: 90vw; width: min(90vw, max(256px, ${width}px)); }
figcaption { color: #fbf3e4; font-size: 14px; margin-top: 12px; }
</style>
</head>
<body>
<figure>
<img alt="${title}" height="${height}" src="data:image/png;base64,${base64}" width="${width}">
<figcaption>${title} · ${width} × ${height} pixels</figcaption>
</figure>
</body>
</html>`;
  return {
    height: encoded.height,
    html:   html,
    width:  encoded.width,
  };
};

/**
 * Builds a self-contained HTML document showing a sprite as an image.
 * @param sprite - The artwork to draw in the preview document.
 * @param options - Settings for the preview document.
 * @param options.background - A colour to place behind transparent pixels.
 * @param options.scale - The number of image pixels each sprite pixel covers.
 * @param options.title - The title shown in the browser tab and caption.
 * @returns The complete HTML document as a string.
 */
const toPreviewHtml = async(
  sprite: Sprite,
  options?: PreviewHtmlOptions,
): Promise<string> => {
  const document = await createPreviewDocument(sprite, options);
  return document.html;
};

/**
 * Writes a sprite preview to a temporary HTML file and opens it.
 * The temporary file is kept until `cleanup` is called, so the browser can
 * finish loading it and the caller can inspect it in CI or headless
 * environments.
 * @param sprite - The artwork to draw in the preview document.
 * @param options - Settings for the preview document and browser.
 * @param options.background - A colour to place behind transparent pixels.
 * @param options.open - Whether to open the preview in the default browser.
 * Defaults to true. Set it to false in CI or headless environments.
 * @param options.scale - The number of image pixels each sprite pixel covers.
 * @param options.title - The title shown in the browser tab and caption.
 * @returns The preview file path, rendered size, and cleanup function.
 * @throws {Error} When the browser cannot be opened. The file path is
 * included so the caller can still open it manually.
 */
const previewSprite = async(
  sprite: Sprite,
  options?: PreviewSpriteOptions,
): Promise<PreviewResult> => {
  const document = await createPreviewDocument(sprite, options);
  const directory = await mkdtemp(join(tmpdir(), "pixel-art-preview-"));
  const filePath = join(directory, "preview.html");
  await writeFile(filePath, document.html, "utf8");
  const shouldOpen = options?.open ?? true;
  if (shouldOpen) {
    try {
      await launchPreviewFile(filePath);
    } catch(error) {
      throw new Error(
        `Could not open the preview in a browser. `
        + `The file is ready at ${filePath}.`,
        { cause: error },
      );
    }
  }
  const cleanup = async(): Promise<void> => {
    await rm(directory, { force: true, recursive: true });
  };
  return {
    cleanup:  cleanup,
    filePath: filePath,
    height:   document.height,
    opened:   shouldOpen,
    width:    document.width,
  };
};

export { previewSprite, toPreviewHtml };
export type { PreviewHtmlOptions, PreviewResult, PreviewSpriteOptions };
