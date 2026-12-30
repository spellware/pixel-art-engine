/**
 * @file Tests for the public package entry point.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */

/* eslint-disable vitest/valid-expect -- Test expectations do not need messages. */
import { describe, expect, it } from "vitest";
import {
  createSprite,
  encodeImage,
  flipSprite,
  parseColour,
  spriteFromRows,
  toPng,
} from "../src/index.js";

describe("public API", () => {
  it("composes the engine from a friendly top level entry point", async() => {
    expect.hasAssertions();
    const base = spriteFromRows(
      [ "ab", ".b" ],
      { a: "#ff8fa6", b: "#2b1a3a" },
    );
    const flipped = flipSprite(base);
    const blank = createSprite(2, 2);
    expect(blank.width).toBe(2);
    expect(parseColour("#ff8fa6").red).toBe(255);
    const encoded = await encodeImage(flipped, { format: "png", scale: 2 });
    expect(encoded.mimeType).toBe("image/png");
    expect(encoded.width).toBe(4);
    const png = await toPng(flipped);
    expect(png[0]).toBe(0x89);
  });
});
