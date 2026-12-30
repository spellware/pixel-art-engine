/**
 * @file Tests for sprite composition and transforms.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */
/* eslint-disable @typescript-eslint/consistent-type-assertions -- Invalid directions are cast to prove runtime guards. */
/* eslint-disable max-lines -- Pixel tables read better as one suite. */
/* eslint-disable max-lines-per-function -- Pixel tables group related checks. */
/* eslint-disable max-nested-callbacks -- Describe and it callbacks nest by design. */
/* eslint-disable stylistic/max-len -- Pixel tables read better unwrapped. */
/* eslint-disable vitest/valid-expect -- Test expectations do not need messages. */
import { describe, expect, it } from "vitest";
import {
  flipSprite,
  outlineSprite,
  pasteSprite,
  scaleSprite,
} from "../src/compose.js";
import { spriteFromColourRows } from "../src/sprite.js";
import { pixelValues } from "./helpers.js";

const twoByTwo = (): ReturnType<typeof spriteFromColourRows> => {
  return spriteFromColourRows([
    [ "#ff0000", "#00ff00" ],
    [ "#0000ff", "#ffffff" ],
  ]);
};

describe("pasteSprite", () => {
  it("pastes opaque pixels and skips transparent ones", () => {
    expect.hasAssertions();
    const base = spriteFromColourRows([
      [ "#ff0000", "#00ff00" ],
      [ "#0000ff", "#ffffff" ],
    ]);
    const top = spriteFromColourRows([ [ "#00000080", null ] ]);
    const result = pasteSprite(base, top);
    expect(pixelValues(result)).toStrictEqual([
      0,
      0,
      0,
      128,
      0,
      255,
      0,
      255,
      0,
      0,
      255,
      255,
      255,
      255,
      255,
      255,
    ]);
    expect(pixelValues(base)[0]).toBe(255);
  });

  it("supports offsets and clips pixels outside the base", () => {
    expect.hasAssertions();
    const base = twoByTwo();
    const top = spriteFromColourRows([
      [ "#111111", "#222222" ],
      [ "#333333", "#444444" ],
    ]);
    expect(pixelValues(pasteSprite(base, top, { x: -1, y: 0 }))).toStrictEqual([
      0x22,
      0x22,
      0x22,
      255,
      0,
      255,
      0,
      255,
      0x44,
      0x44,
      0x44,
      255,
      255,
      255,
      255,
      255,
    ]);
    expect(pixelValues(pasteSprite(base, top, { x: 2, y: 2 }))).toStrictEqual(
      pixelValues(base),
    );
  });

  it("rejects fractional offsets", () => {
    expect.hasAssertions();
    const base = twoByTwo();
    expect(() => {
      return pasteSprite(base, base, { x: 0.5, y: 0 });
    }).toThrow("The horizontal offset must be a whole number.");
    expect(() => {
      return pasteSprite(base, base, { x: 0, y: -1.2 });
    }).toThrow("The vertical offset must be a whole number.");
  });
});

describe("flipSprite", () => {
  it("flips horizontally by default", () => {
    expect.hasAssertions();
    expect(pixelValues(flipSprite(twoByTwo()))).toStrictEqual([
      0,
      255,
      0,
      255,
      255,
      0,
      0,
      255,
      255,
      255,
      255,
      255,
      0,
      0,
      255,
      255,
    ]);
  });

  it("flips vertically on request", () => {
    expect.hasAssertions();
    expect(pixelValues(flipSprite(twoByTwo(), "vertical"))).toStrictEqual([
      0,
      0,
      255,
      255,
      255,
      255,
      255,
      255,
      255,
      0,
      0,
      255,
      0,
      255,
      0,
      255,
    ]);
  });

  it("rejects unknown directions", () => {
    expect.hasAssertions();
    expect(() => {
      return flipSprite(twoByTwo(), "diagonal" as "horizontal");
    }).toThrow("The flip direction must be horizontal or vertical.");
  });
});

describe("scaleSprite", () => {
  it("enlarges a sprite by whole numbers and defaults to one", () => {
    expect.hasAssertions();
    const base = spriteFromColourRows([
      [ "#ff0000" ],
      [ "#00ff00" ],
    ]);
    expect(pixelValues(scaleSprite(base))).toStrictEqual(pixelValues(base));
    const scaled = scaleSprite(base, 2);
    expect(scaled.width).toBe(2);
    expect(scaled.height).toBe(4);
    expect(pixelValues(scaled)).toStrictEqual([
      255,
      0,
      0,
      255,
      255,
      0,
      0,
      255,
      255,
      0,
      0,
      255,
      255,
      0,
      0,
      255,
      0,
      255,
      0,
      255,
      0,
      255,
      0,
      255,
      0,
      255,
      0,
      255,
      0,
      255,
      0,
      255,
    ]);
  });

  it("rejects invalid scales", () => {
    expect.hasAssertions();
    const base = twoByTwo();
    expect(() => {
      return scaleSprite(base, 0);
    }).toThrow("The scale must be a positive whole number.");
    expect(() => {
      return scaleSprite(base, 1.5);
    }).toThrow("The scale must be a positive whole number.");
  });
});

describe("outlineSprite", () => {
  it("outlines four connected neighbours without changing filled pixels", () => {
    expect.hasAssertions();
    const base = spriteFromColourRows([
      [ null, null, null ],
      [ null, "#ff0000", null ],
      [ null, null, null ],
    ]);
    const outlined = outlineSprite(base, "#0000ff");
    expect(pixelValues(outlined)).toStrictEqual([
      0,
      0,
      0,
      0,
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
      255,
      255,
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
      255,
      255,
      0,
      0,
      0,
      0,
    ]);
    expect(pixelValues(base)[16]).toBe(255);
  });

  it("includes diagonal neighbours on request", () => {
    expect.hasAssertions();
    const base = spriteFromColourRows([
      [ null, null, null ],
      [ null, "#ff0000", null ],
      [ null, null, null ],
    ]);
    const outlined = outlineSprite(base, "#0000ff", { diagonals: true });
    expect(pixelValues(outlined)).toStrictEqual([
      0,
      0,
      255,
      255,
      0,
      0,
      255,
      255,
      0,
      0,
      255,
      255,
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
      255,
      255,
      0,
      0,
      255,
      255,
      0,
      0,
      255,
      255,
      0,
      0,
      255,
      255,
    ]);
  });

  it("handles edges and leaves empty sprites alone", () => {
    expect.hasAssertions();
    const corner = spriteFromColourRows([ [ "#ff0000", null ] ]);
    expect(pixelValues(outlineSprite(corner, "#000000"))).toStrictEqual([
      255,
      0,
      0,
      255,
      0,
      0,
      0,
      255,
    ]);
    const empty = spriteFromColourRows([ [ null, null ] ]);
    expect(pixelValues(outlineSprite(empty, "#000000"))).toStrictEqual([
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
});
