/**
 * @file Small numeric, validation and array helpers used across the engine.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */
import { bytesPerPixel } from "./constants.js";

/**
 * Restricts a number to an inclusive range.
 * @param value - The number to restrict.
 * @param minimum - The lowest allowed value.
 * @param maximum - The highest allowed value.
 * @returns The value, raised or lowered to fit the range.
 */
const clamp = (
  value: number,
  minimum: number,
  maximum: number,
): number => {
  return Math.min(Math.max(value, minimum), maximum);
};

/**
 * Reads an item that must exist, failing loudly if it does not.
 * @param items - The array or typed array to read from.
 * @param index - The position to read.
 * @returns The item at that position.
 * @throws {RangeError} When the position is outside the array.
 */
const readAt = <Item>(items: ArrayLike<Item>, index: number): Item => {
  const item = items[index];
  if (item === undefined) {
    throw new RangeError(`Index ${String(index)} is out of range.`);
  }
  return item;
};

/**
 * Checks that a value is a whole number.
 * @param value - The number to check.
 * @param label - What the number represents, for the error message.
 * @throws {RangeError} When the value is not a whole number.
 */
const assertInteger = (value: number, label: string): void => {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`${label} must be a whole number.`);
  }
};

/**
 * Checks that a value is a whole number greater than zero.
 * @param value - The number to check.
 * @param label - What the number represents, for the error message.
 * @throws {RangeError} When the value is not a positive whole number.
 */
const assertPositiveInteger = (value: number, label: string): void => {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new RangeError(`${label} must be a positive whole number.`);
  }
};

/**
 * Finds where one pixel begins in a flat RGBA buffer.
 * @param width - The width of the image in pixels.
 * @param x - The column of the pixel.
 * @param y - The row of the pixel.
 * @returns The index of the pixel's red channel.
 */
const pixelStart = (width: number, x: number, y: number): number => {
  const rowStart = y * width;
  return (rowStart + x) * bytesPerPixel;
};

export { assertInteger, assertPositiveInteger, clamp, pixelStart, readAt };
