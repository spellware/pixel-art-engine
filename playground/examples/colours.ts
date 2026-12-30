/**
 * @file Examples that parse, format and mix colours.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */
import { mixColours, parseColour, toHex } from "../../src/index.js";
import {
  createMeta,
  createStack,
  createSwatches,
  createTextOutput,
} from "../ui.js";
import type { ExampleGroup } from "../types.js";

const parse = (): HTMLElement => {
  const short = parseColour("#F2B6D380");
  const object = parseColour({ blue: 199, green: 165, red: 212 });
  return createStack(
    createSwatches([
      { colour: short, label: "#F2B6D380" },
      { colour: object, label: "RGB object" },
    ]),
    createTextOutput(JSON.stringify({ object, short }, null, 2)),
  );
};

const hex = (): HTMLElement => {
  const opaque = toHex("#F2B6D3");
  const translucent = toHex("#F2B6D380", { includeAlpha: true });
  return createStack(
    createSwatches([
      { colour: parseColour(opaque), label: opaque },
      { colour: parseColour(translucent), label: translucent },
    ]),
    createMeta([
      [ "toHex(\"#F2B6D3\")", opaque ],
      [ "toHex with alpha", translucent ],
    ]),
  );
};

const mix = (): HTMLElement => {
  const mixed = mixColours("#A8577E", "#F2B6D3", 0.5);
  return createStack(
    createSwatches([
      { colour: parseColour("#A8577E"), label: "from" },
      { colour: mixed, label: "50 / 50" },
      { colour: parseColour("#F2B6D3"), label: "to" },
    ]),
    createTextOutput(JSON.stringify(mixed, null, 2)),
  );
};

const colourExamples: ExampleGroup = {
  description: "Parse, format, and blend hex strings or RGB(A) objects.",
  examples:    [
    {
      code: `import { parseColour } from "@spellware/pixel-art-engine";

const short = parseColour("#F2B6D380");
const object = parseColour({
  red: 212,
  green: 165,
  blue: 199,
});`,
      description: "Parses a hex string or RGB(A) object into RGBA channels.",
      id:          "parse-colour",
      name:        "parseColour",
      run:         parse,
    },
    {
      code: `import { toHex } from "@spellware/pixel-art-engine";

toHex("#F2B6D3");
toHex("#F2B6D380", { includeAlpha: true });`,
      description: "Formats a colour as lowercase CSS hexadecimal notation.",
      id:          "to-hex",
      name:        "toHex",
      run:         hex,
    },
    {
      code: `import { mixColours } from "@spellware/pixel-art-engine";

const mixed = mixColours("#A8577E", "#F2B6D3", 0.5);`,
      description: "Blends two colours, including their alpha channels.",
      id:          "mix-colours",
      name:        "mixColours",
      run:         mix,
    },
  ],
  id:   "colours",
  name: "Colours",
};

export { colourExamples };
