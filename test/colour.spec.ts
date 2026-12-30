/**
 * @file Tests for colour parsing, formatting and mixing.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */
/* eslint-disable max-lines-per-function -- Colour tables group related checks. */
/* eslint-disable max-nested-callbacks -- Describe and it callbacks nest by design. */
/* eslint-disable vitest/valid-expect -- Test expectations do not need messages. */
import { describe, expect, it } from "vitest";
import { mixColours, parseColour, toHex } from "../src/colour.js";

describe("parseColour", () => {
  it("treats null and undefined as transparent", () => {
    expect.hasAssertions();
    const expected = {
      alpha: 0,
      blue:  0,
      green: 0,
      red:   0,
    };
    expect(parseColour(null)).toStrictEqual(expected);
    expect(parseColour(undefined)).toStrictEqual(expected);
  });

  it("parses short and long hexadecimal colours", () => {
    expect.hasAssertions();
    expect(parseColour("#f80")).toStrictEqual({
      alpha: 255,
      blue:  0,
      green: 136,
      red:   255,
    });
    expect(parseColour("#f80a")).toStrictEqual({
      alpha: 170,
      blue:  0,
      green: 136,
      red:   255,
    });
    expect(parseColour(" #FF8000 ")).toStrictEqual({
      alpha: 255,
      blue:  0,
      green: 128,
      red:   255,
    });
    expect(parseColour("#ff800080")).toStrictEqual({
      alpha: 128,
      blue:  0,
      green: 128,
      red:   255,
    });
  });

  it("parses RGB and RGBA objects and clamps channels", () => {
    expect.hasAssertions();
    expect(parseColour({
      blue:  -4,
      green: 12.6,
      red:   300,
    })).toStrictEqual({
      alpha: 255,
      blue:  0,
      green: 13,
      red:   255,
    });
    expect(parseColour({
      alpha: 64.4,
      blue:  1,
      green: 2,
      red:   3,
    })).toStrictEqual({
      alpha: 64,
      blue:  1,
      green: 2,
      red:   3,
    });
  });

  it("rejects bad strings and non-finite channels", () => {
    expect.hasAssertions();
    expect(() => {
      return parseColour("#12");
    }).toThrow("Invalid colour");
    expect(() => {
      return parseColour({
        blue:  Number.NaN,
        green: 0,
        red:   0,
      });
    }).toThrow("The blue channel must be a finite number.");
  });
});

describe("toHex", () => {
  it("formats colours as lowercase hexadecimal", () => {
    expect.hasAssertions();
    expect(toHex("#F80")).toBe("#ff8800");
    expect(toHex({ blue: 0, green: 0, red: 255 })).toBe("#ff0000");
  });

  it("includes alpha only when requested", () => {
    expect.hasAssertions();
    expect(toHex("#ff800080", { includeAlpha: true })).toBe("#ff800080");
    expect(toHex("#ff8000", { includeAlpha: false })).toBe("#ff8000");
  });
});

describe("mixColours", () => {
  it("blends colours and alpha at any amount", () => {
    expect.hasAssertions();
    expect(mixColours("#000000", "#ffffff", 0)).toStrictEqual({
      alpha: 255,
      blue:  0,
      green: 0,
      red:   0,
    });
    expect(mixColours("#000000", "#ffffff", 1)).toStrictEqual({
      alpha: 255,
      blue:  255,
      green: 255,
      red:   255,
    });
    expect(mixColours("#00000080", "#ffffff", 0.5)).toStrictEqual({
      alpha: 192,
      blue:  128,
      green: 128,
      red:   128,
    });
  });

  it("clamps amounts outside zero to one and rejects NaN", () => {
    expect.hasAssertions();
    expect(mixColours("#000000", "#ffffff", -2).red).toBe(0);
    expect(mixColours("#000000", "#ffffff", 4).red).toBe(255);
    expect(() => {
      return mixColours("#000000", "#ffffff", Number.NaN);
    }).toThrow("The mix amount must be a finite number.");
  });
});
