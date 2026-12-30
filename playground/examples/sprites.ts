/**
 * @file Examples that build sprites from different kinds of input.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */
import {
  createSprite,
  spriteFromColourRows,
  spriteFromPalette,
  spriteFromRgba,
} from "../../src/index.js";
import { heart } from "../samples.js";
import {
  createMeta,
  createStack,
  describeDimensions,
  renderSpriteFrame,
} from "../ui.js";
import type { ExampleGroup } from "../types.js";

const blank = (): HTMLElement => {
  const sprite = createSprite(4, 4);
  return createStack(
    renderSpriteFrame(sprite),
    createMeta([
      [ "Size", describeDimensions(sprite) ],
      [ "Pixels", String(sprite.width * sprite.height) ],
    ]),
  );
};

const colourRows = (): HTMLElement => {
  const sprite = spriteFromColourRows([
    [ "#F2B6D3", null ],
    [ "#2B1B3D", "#D4A5C7" ],
  ]);
  return createStack(
    renderSpriteFrame(sprite),
    createMeta([ [ "Size", describeDimensions(sprite) ] ]),
  );
};

const paletteGrid = (): HTMLElement => {
  const sprite = spriteFromPalette({
    cells:   [ 0, 1, 2, null, 2, 1, 0, 1 ],
    palette: [ "#2B1B3D", "#F2B6D3", "#D4A5C7" ],
    width:   4,
  });
  return createStack(
    renderSpriteFrame(sprite),
    createMeta([
      [ "Size", describeDimensions(sprite) ],
      [ "Cells", "8" ],
    ]),
  );
};

const rawPixels = (): HTMLElement => {
  const sprite = spriteFromRgba({
    height: 2,
    pixels: new Uint8ClampedArray([
      242,
      182,
      211,
      255,
      212,
      165,
      199,
      255,
      255,
      255,
      255,
      255,
      43,
      27,
      61,
      128,
    ]),
    width: 2,
  });
  return createStack(
    renderSpriteFrame(sprite),
    createMeta([ [ "Size", describeDimensions(sprite) ] ]),
  );
};

const rows = (): HTMLElement => {
  return createStack(
    renderSpriteFrame(heart),
    createMeta([
      [ "Size", describeDimensions(heart) ],
      [ "Palette", "a: #F2B6D3, b: #FFFFFF" ],
    ]),
  );
};

const spriteExamples: ExampleGroup = {
  description: "Start with text rows, colour grids, palette indexes or pixels.",
  examples:    [
    {
      code: `import { createSprite } from "@spellware/pixel-art-engine";

const blank = createSprite(4, 4);
// A 4 by 4 grid of transparent pixels`,
      description: "Creates a blank, fully transparent sprite.",
      id:          "create-sprite",
      name:        "createSprite",
      run:         blank,
    },
    {
      code: `import { spriteFromRows } from "@spellware/pixel-art-engine";

const heart = spriteFromRows(
  [
    ".aa.aa.",
    "abaaaaa",
    "aaaaaaa",
    ".aaaaa.",
    "..aaa..",
    "...a...",
  ],
  {
    a: "#F2B6D3",
    b: "#FFFFFF",
  },
);`,
      description: "Builds a sprite from character rows and a palette.",
      id:          "sprite-from-rows",
      name:        "spriteFromRows",
      run:         rows,
    },
    {
      code: `import { spriteFromColourRows } from "@spellware/pixel-art-engine";

const sprite = spriteFromColourRows([
  ["#F2B6D3", null],
  ["#2B1B3D", "#D4A5C7"],
]);`,
      description: "Builds a sprite from a grid of colours and transparency.",
      id:          "sprite-from-colour-rows",
      name:        "spriteFromColourRows",
      run:         colourRows,
    },
    {
      code: `import { spriteFromPalette } from "@spellware/pixel-art-engine";

const sprite = spriteFromPalette({
  width: 4,
  cells: [0, 1, 2, null, 2, 1, 0, 1],
  palette: ["#2B1B3D", "#F2B6D3", "#D4A5C7"],
});`,
      description: "Maps a flat list of palette indexes to pixels.",
      id:          "sprite-from-palette",
      name:        "spriteFromPalette",
      run:         paletteGrid,
    },
    {
      code: `import { spriteFromRgba } from "@spellware/pixel-art-engine";

const sprite = spriteFromRgba({
  width: 2,
  height: 2,
  pixels: new Uint8ClampedArray([
    242, 182, 211, 255,
    212, 165, 199, 255,
    255, 255, 255, 255,
    43, 27, 61, 128,
  ]),
});`,
      description: "Copies raw RGBA pixel data into a sprite.",
      id:          "sprite-from-rgba",
      name:        "spriteFromRgba",
      run:         rawPixels,
    },
  ],
  id:   "sprites",
  name: "Creating sprites",
};

export { spriteExamples };
