/**
 * @file Examples for browser canvas and ImageData output.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */
import { toCanvas, toImageData } from "../../src/index.js";
import { heart } from "../samples.js";
import {
  createElement,
  createMeta,
  createStack,
} from "../ui.js";
import type { ExampleGroup } from "../types.js";

const canvas = (): HTMLElement => {
  const result = toCanvas(heart, {
    background: "#F5F5F5",
    scale:      8,
  });
  const frame = createElement("div", { className: "sprite-frame" });
  frame.append(result);
  return createStack(
    frame,
    createMeta([
      [ "Element", result.tagName.toLowerCase() ],
      [ "Size", `${String(result.width)} × ${String(result.height)} px` ],
    ]),
  );
};

const imageData = (): HTMLElement => {
  const data = toImageData(heart, { scale: 8 });
  const preview = document.createElement("canvas");
  preview.width = data.width;
  preview.height = data.height;
  const context = preview.getContext("2d");
  if (context === null) {
    throw new Error("The browser could not create a 2D context.");
  }
  context.putImageData(data, 0, 0);
  const frame = createElement("div", { className: "sprite-frame checker" });
  frame.append(preview);
  return createStack(
    frame,
    createMeta([
      [ "Size", `${String(data.width)} × ${String(data.height)} px` ],
      [ "Data", `${String(data.data.length)} RGBA values` ],
    ]),
  );
};

const browserExamples: ExampleGroup = {
  description: "Draw directly into browser surfaces for apps and games.",
  examples:    [
    {
      code: `import { toCanvas } from "@spellware/pixel-art-engine";

const canvas = toCanvas(heart, {
  background: "#F5F5F5",
  scale: 8,
});`,
      description: "Draws a sprite onto a new canvas element.",
      id:          "to-canvas",
      name:        "toCanvas",
      run:         canvas,
    },
    {
      code: `import { toImageData } from "@spellware/pixel-art-engine";

const imageData = toImageData(heart, { scale: 8 });
// Draw it with context.putImageData(imageData, 0, 0)`,
      description: "Returns browser ImageData with the rendered pixels.",
      id:          "to-image-data",
      name:        "toImageData",
      run:         imageData,
    },
  ],
  id:   "browser",
  name: "Browser surfaces",
};

export { browserExamples };
