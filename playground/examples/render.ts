/**
 * @file Examples for rendering sprites and compositing backgrounds.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */
import {
  compositeOverBackground,
  parseColour,
  renderSprite,
  spriteFromRows,
} from "../../src/index.js";
import { heart } from "../samples.js";
import {
  createMeta,
  createSpritePair,
  createStack,
  renderSpriteFrame,
} from "../ui.js";
import type { ExampleGroup } from "../types.js";

const render = (): HTMLElement => {
  const image = renderSprite(heart, { scale: 8 });
  return createStack(
    renderSpriteFrame(image),
    createMeta([
      [ "Width", String(image.width) ],
      [ "Height", String(image.height) ],
      [ "RGBA values", String(image.pixels.length) ],
    ]),
  );
};

const composite = (): HTMLElement => {
  const sprite = spriteFromRows(
    [ "a.", ".a" ],
    { a: "#A8577E" },
  );
  const rendered = renderSprite(sprite, { scale: 8 });
  const composited = compositeOverBackground(
    rendered,
    parseColour("#2B1B3D"),
  );
  return createSpritePair(
    { caption: "rendered", sprite: rendered },
    { caption: "composited", sprite: composited },
  );
};

const renderExamples: ExampleGroup = {
  description: "Turn a sprite into RGBA pixels or place it over a colour.",
  examples:    [
    {
      code: `import {
  renderSprite,
} from "@spellware/pixel-art-engine";

const image = renderSprite(heart, { scale: 8 });
// image.width, image.height and image.pixels`,
      description: "Renders a sprite into flat RGBA pixels and returns its "
        + "dimensions.",
      id:   "render-sprite",
      name: "renderSprite",
      run:  render,
    },
    {
      code: `import {
  compositeOverBackground,
  parseColour,
  renderSprite,
  spriteFromRows,
} from "@spellware/pixel-art-engine";

const sprite = spriteFromRows(
  ["a.", ".a"],
  { a: "#A8577E" },
);
const rendered = renderSprite(sprite, { scale: 8 });
const composited = compositeOverBackground(
  rendered,
  parseColour("#2B1B3D"),
);`,
      description: "Layers rendered pixels over a background colour.",
      id:          "composite-over-background",
      name:        "compositeOverBackground",
      run:         composite,
    },
  ],
  id:   "rendering",
  name: "Rendering",
};

export { renderExamples };
