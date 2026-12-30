/**
 * @file Shared sample sprites used by the playground examples.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */
import { spriteFromRows, type Sprite } from "../src/index.js";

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
);

const arrow = spriteFromRows(
  [
    "a....",
    "aaa..",
    "aaaaa",
    "aaa..",
    "a....",
  ],
  { a: "#D4A5C7" },
);

const tiny: Sprite = spriteFromRows(
  [
    "ab",
    "ba",
  ],
  {
    a: "#F2B6D3",
    b: "#2B1B3D",
  },
);

export { arrow, heart, tiny };
