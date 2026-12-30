/**
 * @file Node-side helpers called by the playground dev server.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */
import { readFile } from "node:fs/promises";
import {
  previewSprite,
  toPreviewHtml,
  type PreviewSpriteOptions,
} from "../src/preview.js";
import { heart } from "./samples.js";
import type { PreviewSnapshot } from "./types.js";

const previewOptions: PreviewSpriteOptions = {
  background: "#F5F5F5",
  scale:      8,
  title:      "My heart",
};

/**
 * Generates the preview HTML for the sample heart.
 * @returns The complete preview HTML document.
 */
const renderPreviewHtml = async(): Promise<string> => {
  return await toPreviewHtml(heart, previewOptions);
};

/**
 * Runs previewSprite without opening a browser and returns its output.
 * @returns The metadata, file path and HTML content of the preview.
 */
const runPreviewSprite = async(): Promise<PreviewSnapshot> => {
  const result = await previewSprite(heart, {
    ...previewOptions,
    open: false,
  });
  const html = await readFile(result.filePath, "utf8");
  await result.cleanup();
  return {
    filePath: result.filePath,
    height:   result.height,
    html:     html,
    opened:   result.opened,
    width:    result.width,
  };
};

export { renderPreviewHtml, runPreviewSprite };
