/**
 * @file Tests for the shared helpers.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */
/* eslint-disable max-nested-callbacks -- Describe and it callbacks nest by design. */
/* eslint-disable vitest/valid-expect -- Test expectations do not need messages. */
import { describe, expect, it } from "vitest";
import {
  assertInteger,
  assertPositiveInteger,
  clamp,
  pixelStart,
  readAt,
} from "../src/helpers.js";

describe("helpers", () => {
  it("clamps values to the requested range", () => {
    expect.hasAssertions();
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-2, 0, 10)).toBe(0);
    expect(clamp(20, 0, 10)).toBe(10);
  });

  it("reads items and throws when the index is missing", () => {
    expect.hasAssertions();
    expect(readAt([ "a", "b" ], 1)).toBe("b");
    expect(() => {
      return readAt([ "a" ], 4);
    }).toThrow("Index 4 is out of range.");
  });

  it("accepts whole numbers and rejects fractions", () => {
    expect.hasAssertions();
    expect(() => {
      assertInteger(-3, "The offset");
    }).not.toThrow();
    expect(() => {
      assertInteger(1.5, "The offset");
    }).toThrow("The offset must be a whole number.");
  });

  it("accepts positive whole numbers and rejects others", () => {
    expect.hasAssertions();
    expect(() => {
      assertPositiveInteger(1, "The size");
    }).not.toThrow();
    expect(() => {
      assertPositiveInteger(0, "The size");
    }).toThrow("The size must be a positive whole number.");
    expect(() => {
      assertPositiveInteger(2.5, "The size");
    }).toThrow("The size must be a positive whole number.");
  });

  it("calculates where a pixel starts in a buffer", () => {
    expect.hasAssertions();
    expect(pixelStart(3, 2, 1)).toBe(20);
  });
});
