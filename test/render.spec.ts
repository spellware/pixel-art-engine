/**
 * @file Tests for rendering and background compositing.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */

/* eslint-disable max-lines-per-function -- Pixel tables group related checks. */
/* eslint-disable max-nested-callbacks -- Describe and it callbacks nest by design. */
/* eslint-disable vitest/valid-expect -- Test expectations do not need messages. */
import { describe, expect, it } from "vitest";
import { parseColour } from "../src/colour.js";
import { compositeOverBackground, renderSprite } from "../src/render.js";
import { spriteFromColourRows } from "../src/sprite.js";
import { pixelValues } from "./helpers.js";

describe("renderSprite", () => {
  it("renders at the natural size by default and scales on request", () => {
    expect.hasAssertions();
    const sprite = spriteFromColourRows([ [ "#ff0000", "#00ff00" ] ]);
    const natural = renderSprite(sprite);
    expect(natural.width).toBe(2);
    expect(natural.height).toBe(1);
    expect(pixelValues(natural)).toStrictEqual(pixelValues(sprite));
    const scaled = renderSprite(sprite, { scale: 2 });
    expect(scaled.width).toBe(4);
    expect(scaled.height).toBe(2);
    expect(pixelValues(scaled)).toStrictEqual([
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
    ]);
  });

  it("rejects invalid scales", () => {
    expect.hasAssertions();
    const sprite = spriteFromColourRows([ [ "#ff0000" ] ]);
    expect(() => {
      return renderSprite(sprite, { scale: 0 });
    }).toThrow("The scale must be a positive whole number.");
  });
});

describe("compositeOverBackground", () => {
  it("fills transparent pixels with the background colour", () => {
    expect.hasAssertions();
    const image = renderSprite(spriteFromColourRows([ [ null ] ]));
    const result = compositeOverBackground(image, parseColour("#ff0000"));
    expect(pixelValues(result)).toStrictEqual([ 255, 0, 0, 255 ]);
  });

  it("keeps opaque pixels and blends translucent ones", () => {
    expect.hasAssertions();
    const image = renderSprite(spriteFromColourRows([
      [ "#00ff00", "#ff000080" ],
    ]));
    const result = compositeOverBackground(image, parseColour("#ffffff"));
    expect(pixelValues(result)).toStrictEqual([
      0,
      255,
      0,
      255,
      255,
      127,
      127,
      255,
    ]);
  });

  it("leaves fully transparent pixels clear over a clear background", () => {
    expect.hasAssertions();
    const image = renderSprite(spriteFromColourRows([ [ null ] ]));
    const result = compositeOverBackground(image, parseColour(null));
    expect(pixelValues(result)).toStrictEqual([ 0, 0, 0, 0 ]);
  });
});
