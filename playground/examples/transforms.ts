/**
 * @file Examples that compose and transform sprites.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */
import {
  flipSprite,
  outlineSprite,
  pasteSprite,
  scaleSprite,
  spriteFromRows,
} from "../../src/index.js";
import { arrow, tiny } from "../samples.js";
import {
  createElement,
  createMeta,
  createSpritePair,
  createStack,
  describeDimensions,
  renderSpriteFrame,
} from "../ui.js";
import type { ExampleGroup } from "../types.js";

const paste = (): HTMLElement => {
  const base = spriteFromRows(
    [ "aaaaa", "aaaaa", "aaaaa", "aaaaa" ],
    { a: "#D4A5C7" },
  );
  const eyes = spriteFromRows(
    [ ".bb.", ".bb." ],
    { b: "#2B1B3D" },
  );
  const result = pasteSprite(base, eyes, { x: 1, y: 1 });
  return createStack(
    renderSpriteFrame(result),
    createMeta([ [ "Size", describeDimensions(result) ] ]),
  );
};

const flip = (): HTMLElement => {
  const flipped = flipSprite(arrow, "horizontal");
  return createSpritePair(
    { caption: "original", sprite: arrow },
    { caption: "flipped", sprite: flipped },
  );
};

const scale = (): HTMLElement => {
  const scaled = scaleSprite(tiny, 4);
  const pair = createElement("div", { className: "sprite-pair" });
  const before = createElement("figure", { className: "sprite-card" });
  before.append(
    renderSpriteFrame(tiny, { scale: 12 }),
    createElement("figcaption", { text: "2 × 2 px" }),
  );
  const after = createElement("figure", { className: "sprite-card" });
  after.append(
    renderSpriteFrame(scaled, { scale: 12 }),
    createElement("figcaption", { text: "8 × 8 px" }),
  );
  pair.append(before, after);
  return createStack(
    pair,
    createMeta([ [ "Result", describeDimensions(scaled) ] ]),
  );
};

const outline = (): HTMLElement => {
  const shape = spriteFromRows(
    [ ".aa.", "aaaa", ".aa." ],
    { a: "#D4A5C7" },
  );
  const outlined = outlineSprite(shape, "#2B1B3D");
  return createSpritePair(
    { caption: "shape", sprite: shape },
    { caption: "outlined", sprite: outlined },
  );
};

const transformExamples: ExampleGroup = {
  description: "Layer, mirror, enlarge, and outline sprites without "
    + "changing the original.",
  examples: [
    {
      code: `import {
  pasteSprite,
  spriteFromRows,
} from "@spellware/pixel-art-engine";

const base = spriteFromRows(
  ["aaaaa", "aaaaa", "aaaaa", "aaaaa"],
  { a: "#D4A5C7" },
);
const eyes = spriteFromRows(
  [".bb.", ".bb."],
  { b: "#2B1B3D" },
);

const result = pasteSprite(base, eyes, { x: 1, y: 1 });`,
      description: "Lays one sprite over another, skipping transparent pixels.",
      id:          "paste-sprite",
      name:        "pasteSprite",
      run:         paste,
    },
    {
      code: `import { flipSprite } from "@spellware/pixel-art-engine";

// arrow was built with spriteFromRows
const flipped = flipSprite(arrow, "horizontal");`,
      description: "Flips a sprite left to right, or top to bottom.",
      id:          "flip-sprite",
      name:        "flipSprite",
      run:         flip,
    },
    {
      code: `import { scaleSprite } from "@spellware/pixel-art-engine";

const scaled = scaleSprite(tiny, 4);
// 2 × 2 becomes 8 × 8, with every pixel kept crisp`,
      description: "Enlarges a sprite by a whole number without blurring it.",
      id:          "scale-sprite",
      name:        "scaleSprite",
      run:         scale,
    },
    {
      code: `import {
  outlineSprite,
  spriteFromRows,
} from "@spellware/pixel-art-engine";

const shape = spriteFromRows(
  [".aa.", "aaaa", ".aa."],
  { a: "#D4A5C7" },
);
const outlined = outlineSprite(shape, "#2B1B3D");`,
      description: "Adds a one-pixel outline around filled pixels.",
      id:          "outline-sprite",
      name:        "outlineSprite",
      run:         outline,
    },
  ],
  id:   "transforms",
  name: "Transforming sprites",
};

export { transformExamples };
