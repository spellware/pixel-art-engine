/**
 * @file Collects every playground example group in display order.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */
import { browserExamples } from "./browser.js";
import { colourExamples } from "./colours.js";
import { encodeExamples } from "./encode.js";
import { previewExamples } from "./preview.js";
import { renderExamples } from "./render.js";
import { spriteExamples } from "./sprites.js";
import { transformExamples } from "./transforms.js";
import type { ExampleGroup } from "../types.js";

const exampleGroups: Array<ExampleGroup> = [
  spriteExamples,
  transformExamples,
  colourExamples,
  renderExamples,
  encodeExamples,
  browserExamples,
  previewExamples,
];

export { exampleGroups };
