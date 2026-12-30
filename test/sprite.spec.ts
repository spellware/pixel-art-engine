/**
 * @file Tests for sprite constructors.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */
/* eslint-disable max-lines -- Sprite suites read better in one file. */
/* eslint-disable max-lines-per-function -- Sprite tables group related checks. */
/* eslint-disable max-nested-callbacks -- Describe and it callbacks nest by design. */
/* eslint-disable stylistic/max-len -- Validation messages read better unwrapped. */
/* eslint-disable vitest/valid-expect -- Test expectations do not need messages. */
import { describe, expect, it } from "vitest";
import {
  createSprite,
  spriteFromColourRows,
  spriteFromPalette,
  spriteFromRgba,
  spriteFromRows,
} from "../src/sprite.js";
import { pixelValues } from "./helpers.js";

describe("createSprite", () => {
  it("creates a transparent grid of the requested size", () => {
    expect.hasAssertions();
    const sprite = createSprite(2, 3);
    expect(sprite.width).toBe(2);
    expect(sprite.height).toBe(3);
    expect(sprite.pixels).toHaveLength(24);
    expect(pixelValues(sprite).every((value) => {
      return value === 0;
    })).toBeTruthy();
  });

  it("rejects invalid dimensions", () => {
    expect.hasAssertions();
    expect(() => {
      return createSprite(0, 2);
    }).toThrow("The sprite width must be a positive whole number.");
    expect(() => {
      return createSprite(2, -1);
    }).toThrow("The sprite height must be a positive whole number.");
  });
});

describe("spriteFromRows", () => {
  it("builds a sprite from characters and palette colours", () => {
    expect.hasAssertions();
    const sprite = spriteFromRows(
      [ "ab.", ".ba" ],
      {
        a: "#ff0000",
        b: { blue: 255, green: 0, red: 0 },
      },
    );
    expect(sprite.width).toBe(3);
    expect(sprite.height).toBe(2);
    const expected = [
      255,
      0,
      0,
      255,
      0,
      0,
      255,
      255,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      255,
      255,
      255,
      0,
      0,
      255,
    ];
    expect(pixelValues(sprite)).toStrictEqual(expected);
  });

  it("allows transparent palette entries and repeated characters", () => {
    expect.hasAssertions();
    const sprite = spriteFromRows([ "aa" ], { a: null });
    expect(pixelValues(sprite).every((value) => {
      return value === 0;
    })).toBeTruthy();
  });

  it("accepts letters, numbers and full stops", () => {
    expect.hasAssertions();
    const palette = Object.fromEntries([
      [ "0", "#000000" ],
      [ "9", "#ffffff" ],
      [ "A", "#ff0000" ],
      [ "z", "#00ff00" ],
    ]);
    const sprite = spriteFromRows([ "A0z9.." ], palette);
    expect(pixelValues(sprite)).toStrictEqual([
      255,
      0,
      0,
      255,
      0,
      0,
      0,
      255,
      0,
      255,
      0,
      255,
      255,
      255,
      255,
      255,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
    ]);
  });

  it("rejects characters outside letters, numbers and full stops", () => {
    expect.hasAssertions();
    expect(() => {
      return spriteFromRows([ "a!" ], { a: "#fff" });
    }).toThrow(
      "Row 0 contains \"!\", which is not allowed. Use only A-Z, a-z, 0-9, and full stops.",
    );
    expect(() => {
      return spriteFromRows([ "é" ], {});
    }).toThrow(
      "Row 0 contains \"é\", which is not allowed. Use only A-Z, a-z, 0-9, and full stops.",
    );
    expect(() => {
      return spriteFromRows([ "😀" ], {});
    }).toThrow(
      "Row 0 contains \"😀\", which is not allowed. Use only A-Z, a-z, 0-9, and full stops.",
    );
    expect(() => {
      return spriteFromRows([ "a b" ], { a: "#fff" });
    }).toThrow(
      "Row 0 contains \" \", which is not allowed. Use only A-Z, a-z, 0-9, and full stops.",
    );
  });

  it("rejects empty, ragged and unknown rows", () => {
    expect.hasAssertions();
    expect(() => {
      return spriteFromRows([], {});
    }).toThrow("A sprite needs at least one row with at least one pixel.");
    expect(() => {
      return spriteFromRows([ "" ], {});
    }).toThrow("A sprite needs at least one row with at least one pixel.");
    expect(() => {
      return spriteFromRows([ "aa", "a" ], { a: "#fff" });
    }).toThrow("Row 1 is 1 pixels wide, but the first row is 2.");
    expect(() => {
      return spriteFromRows([ "az" ], { a: "#fff" });
    }).toThrow("Row 0 uses \"z\", which is not in the palette.");
  });
});

describe("spriteFromColourRows", () => {
  it("builds a sprite from colour rows", () => {
    expect.hasAssertions();
    const sprite = spriteFromColourRows([
      [ "#ff0000", null, "#00ff0080" ],
      [ undefined, { blue: 255, green: 0, red: 0 }, "#ffffff" ],
    ]);
    expect(sprite.width).toBe(3);
    expect(sprite.height).toBe(2);
    expect(pixelValues(sprite)).toStrictEqual([
      255,
      0,
      0,
      255,
      0,
      0,
      0,
      0,
      0,
      255,
      0,
      128,
      0,
      0,
      0,
      0,
      0,
      0,
      255,
      255,
      255,
      255,
      255,
      255,
    ]);
  });

  it("rejects empty and ragged colour rows", () => {
    expect.hasAssertions();
    expect(() => {
      return spriteFromColourRows([]);
    }).toThrow("A sprite needs at least one row with at least one pixel.");
    expect(() => {
      return spriteFromColourRows([ [ "#fff" ], [ "#fff", "#000" ] ]);
    }).toThrow("Row 1 is 2 pixels wide, but the first row is 1.");
  });
});

describe("spriteFromPalette", () => {
  it("builds a sprite from palette indexes with an explicit height", () => {
    expect.hasAssertions();
    const sprite = spriteFromPalette({
      cells:   [ 1, 0, null, 1 ],
      height:  2,
      palette: [ "#ff0000", "#0000ff" ],
      width:   2,
    });
    expect(pixelValues(sprite)).toStrictEqual([
      0,
      0,
      255,
      255,
      255,
      0,
      0,
      255,
      0,
      0,
      0,
      0,
      0,
      0,
      255,
      255,
    ]);
  });

  it("infers the height and allows undefined cells", () => {
    expect.hasAssertions();
    const sprite = spriteFromPalette({
      cells:   [ 0, undefined, 1 ],
      palette: [ { blue: 0, green: 255, red: 0 }, "#ff0000" ],
      width:   3,
    });
    expect(sprite.height).toBe(1);
    expect(pixelValues(sprite)).toStrictEqual([
      0,
      255,
      0,
      255,
      0,
      0,
      0,
      0,
      255,
      0,
      0,
      255,
    ]);
  });

  it("rejects bad dimensions, counts and indexes", () => {
    expect.hasAssertions();
    expect(() => {
      return spriteFromPalette({ cells: [], palette: [], width: 0 });
    }).toThrow("The sprite width must be a positive whole number.");
    expect(() => {
      return spriteFromPalette({ cells: [], palette: [], width: 2 });
    }).toThrow("A sprite needs at least one cell.");
    expect(() => {
      return spriteFromPalette({ cells: [ 0, 1, 2 ], palette: [], width: 2 });
    }).toThrow("The cell count (3) is not a multiple of the width (2).");
    expect(() => {
      return spriteFromPalette({
        cells:   [ 0 ],
        height:  0,
        palette: [],
        width:   1,
      });
    }).toThrow("The sprite height must be a positive whole number.");
    expect(() => {
      return spriteFromPalette({
        cells:   [ 0 ],
        height:  2,
        palette: [],
        width:   1,
      });
    }).toThrow("A 1 by 2 sprite needs 2 cells, but the cell list has 1.");
    expect(() => {
      return spriteFromPalette({
        cells:   [ 0 ],
        palette: [ "#fff" ],
        width:   1,
      });
    }).not.toThrow();
    expect(() => {
      return spriteFromPalette({
        cells:   [ 4 ],
        palette: [ "#fff" ],
        width:   1,
      });
    }).toThrow(
      "Cell 0 uses palette index 4, which is outside a palette of size 1.",
    );
    expect(() => {
      return spriteFromPalette({
        cells:   [ -1 ],
        palette: [ "#fff" ],
        width:   1,
      });
    }).toThrow(
      "Cell 0 uses palette index -1, which is outside a palette of size 1.",
    );
    expect(() => {
      return spriteFromPalette({
        cells:   [ 0.5 ],
        palette: [ "#fff" ],
        width:   1,
      });
    }).toThrow(
      "Cell 0 uses palette index 0.5, which is outside a palette of size 1.",
    );
  });
});

describe("spriteFromRgba", () => {
  it("copies RGBA data and accepts typed arrays and plain arrays", () => {
    expect.hasAssertions();
    const source = new Uint8ClampedArray([ 1, 2, 3, 4 ]);
    const sprite = spriteFromRgba({ height: 1, pixels: source, width: 1 });
    source[0] = 99;
    expect(pixelValues(sprite)).toStrictEqual([ 1, 2, 3, 4 ]);
    expect(spriteFromRgba({
      height: 1,
      pixels: [ 5, 6, 7, 8 ],
      width:  1,
    }).pixels[0]).toBe(5);
  });

  it("rejects invalid dimensions and pixel counts", () => {
    expect.hasAssertions();
    expect(() => {
      return spriteFromRgba({ height: 1, pixels: [], width: 0 });
    }).toThrow("The sprite width must be a positive whole number.");
    expect(() => {
      return spriteFromRgba({ height: 0, pixels: [], width: 1 });
    }).toThrow("The sprite height must be a positive whole number.");
    expect(() => {
      return spriteFromRgba({ height: 2, pixels: [ 1, 2, 3, 4 ], width: 1 });
    }).toThrow("A 1 by 2 sprite needs 8 values, but the pixel list has 4.");
  });
});
