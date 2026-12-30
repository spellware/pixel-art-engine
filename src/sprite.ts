/**
 * @file Constructors that turn rows, colour arrays and raw pixels into sprites.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */
import { parseColour } from "./colour.js";
import {
  alphaOffset,
  blueOffset,
  bytesPerPixel,
  greenOffset,
  redOffset,
} from "./constants.js";
import {
  assertPositiveInteger,
  pixelStart,
  readAt,
} from "./helpers.js";
import type {
  ColourInput,
  Palette,
  PaletteGridOptions,
  Point,
  Rgba,
  RgbaGridOptions,
  Sprite,
} from "./types/index.js";

const allowedCharacterPattern = /^[\dA-Za-z.]$/u;

/**
 * Writes a parsed colour into one pixel of a sprite.
 * @param sprite - The sprite to change.
 * @param point - The column and row to write.
 * @param colour - The colour to write.
 */
const writeColour = (
  sprite: Sprite,
  point: Point,
  colour: Rgba,
): void => {
  const start = pixelStart(sprite.width, point.x, point.y);
  sprite.pixels[start + redOffset] = colour.red;
  sprite.pixels[start + greenOffset] = colour.green;
  sprite.pixels[start + blueOffset] = colour.blue;
  sprite.pixels[start + alphaOffset] = colour.alpha;
};

/**
 * Splits a row into Unicode characters, keeping surrogate pairs whole.
 * @param row - The row of text to split.
 * @returns One string per character in the row.
 */
const splitCharacters = (row: string): Array<string> => {
  // eslint-disable-next-line unicorn/prefer-spread -- Array.from keeps surrogate pairs whole.
  return Array.from(row);
};

/**
 * Checks that the first row exists and has at least one pixel.
 * @param rows - The rows to check.
 * @returns The number of pixels in the first row.
 * @throws {Error} When the rows are empty or start with an empty row.
 */
const readFirstRowWidth = (
  rows: ReadonlyArray<ReadonlyArray<unknown>>,
): number => {
  const [ firstRow ] = rows;
  if (firstRow === undefined || firstRow.length === 0) {
    throw new Error(
      "A sprite needs at least one row with at least one pixel.",
    );
  }
  return firstRow.length;
};

/**
 * Checks that a row matches the sprite width.
 * @param actual - How wide the row is.
 * @param expected - How wide the row should be.
 * @param rowIndex - The row number, for the error message.
 * @throws {Error} When the row is the wrong width.
 */
const assertRowWidth = (
  actual: number,
  expected: number,
  rowIndex: number,
): void => {
  if (actual !== expected) {
    throw new Error(
      `Row ${String(rowIndex)} is ${String(actual)} pixels wide, `
      + `but the first row is ${String(expected)}.`,
    );
  }
};

/**
 * Creates a blank, fully transparent sprite.
 * @param width - The width in pixels.
 * @param height - The height in pixels.
 * @returns The new sprite.
 * @throws {RangeError} When either dimension is not a positive whole number.
 */
const createSprite = (width: number, height: number): Sprite => {
  assertPositiveInteger(width, "The sprite width");
  assertPositiveInteger(height, "The sprite height");
  return {
    height: height,
    pixels: new Uint8ClampedArray(width * height * bytesPerPixel),
    width:  width,
  };
};

/**
 * Builds a sprite from rows of characters and a palette.
 * Rows may only contain A-Z, a-z, 0-9, and full stops. A full stop is
 * transparent. Every other character must be in the palette. Palette colours
 * can be hexadecimal strings or RGB(A) objects.
 * @param rows - The rows of the picture, all the same width.
 * @param palette - The colour for each character.
 * @returns The finished sprite.
 * @throws {Error} When the rows are empty or ragged, use an unknown
 * character, or contain a character outside A-Z, a-z, 0-9, and full stops.
 */
const spriteFromRows = (
  rows: ReadonlyArray<string>,
  palette: Palette,
): Sprite => {
  const characterRows = rows.map((row) => {
    return splitCharacters(row);
  });
  const width = readFirstRowWidth(characterRows);
  const sprite = createSprite(width, characterRows.length);
  for (const [ rowIndex, characters ] of characterRows.entries()) {
    assertRowWidth(characters.length, width, rowIndex);
    for (const [ columnIndex, character ] of characters.entries()) {
      if (!allowedCharacterPattern.test(character)) {
        throw new Error(
          `Row ${String(rowIndex)} contains "${character}", which is not `
          + "allowed. Use only A-Z, a-z, 0-9, and full stops.",
        );
      }
      if (character === ".") {
        continue;
      }
      if (!Object.hasOwn(palette, character)) {
        throw new Error(
          `Row ${String(rowIndex)} uses "${character}", `
          + "which is not in the palette.",
        );
      }
      writeColour(
        sprite,
        { x: columnIndex, y: rowIndex },
        parseColour(palette[character]),
      );
    }
  }
  return sprite;
};

/**
 * Builds a sprite from a grid of colours.
 * Null or undefined entries become transparent pixels.
 * @param rows - The rows of colours, all the same width.
 * @returns The finished sprite.
 * @throws {Error} When the rows are empty or ragged.
 */
const spriteFromColourRows = (
  rows: ReadonlyArray<ReadonlyArray<ColourInput>>,
): Sprite => {
  const width = readFirstRowWidth(rows);
  const sprite = createSprite(width, rows.length);
  for (const [ rowIndex, row ] of rows.entries()) {
    assertRowWidth(row.length, width, rowIndex);
    for (const [ columnIndex, colour ] of row.entries()) {
      writeColour(
        sprite,
        { x: columnIndex, y: rowIndex },
        parseColour(colour),
      );
    }
  }
  return sprite;
};

/**
 * Works out the height of a palette grid from its cells and width.
 * @param cells - Flat row-major values, one per pixel in the grid.
 * @param width - How many columns the grid has.
 * @returns How many rows those cells fill when laid out.
 * @throws {Error} When the cell count cannot form a rectangle.
 */
const inferPaletteGridHeight = (
  cells: ReadonlyArray<unknown>,
  width: number,
): number => {
  if (cells.length === 0) {
    throw new Error("A sprite needs at least one cell.");
  }
  if (cells.length % width !== 0) {
    throw new Error(
      `The cell count (${String(cells.length)}) is not a multiple `
      + `of the width (${String(width)}).`,
    );
  }
  return cells.length / width;
};

/**
 * Reads one palette index, rejecting missing or out of range entries.
 * @param paletteIndex - The index stored in the cell.
 * @param palette - The palette the index refers to.
 * @param cellIndex - The cell number, for the error message.
 * @returns The colour entry the index refers to.
 * @throws {RangeError} When the index is not a valid palette position.
 */
const readPaletteEntry = (
  paletteIndex: number,
  palette: ReadonlyArray<ColourInput>,
  cellIndex: number,
): ColourInput => {
  const isValidIndex = Number.isSafeInteger(paletteIndex)
    && paletteIndex >= 0
    && paletteIndex < palette.length;
  if (!isValidIndex) {
    throw new RangeError(
      `Cell ${String(cellIndex)} uses palette index `
      + `${String(paletteIndex)}, which is outside a palette of size `
      + `${String(palette.length)}.`,
    );
  }
  return readAt(palette, paletteIndex);
};

/**
 * Builds a sprite from a flat list of palette indexes.
 * This is the same indexed layout used for paint-by-number grids.
 * @param options - The grid dimensions, cells, and palette.
 * @returns The finished sprite.
 * @throws {Error} When the cell count does not fit the dimensions.
 * @throws {RangeError} When a cell uses an invalid palette index.
 */
const spriteFromPalette = (options: PaletteGridOptions): Sprite => {
  const { cells, palette, width } = options;
  assertPositiveInteger(width, "The sprite width");
  const height = options.height ?? inferPaletteGridHeight(cells, width);
  assertPositiveInteger(height, "The sprite height");
  if (cells.length !== width * height) {
    throw new Error(
      `A ${String(width)} by ${String(height)} sprite needs `
      + `${String(width * height)} cells, but the cell list has `
      + `${String(cells.length)}.`,
    );
  }
  const sprite = createSprite(width, height);
  for (const [ cellIndex, paletteIndex ] of cells.entries()) {
    if (paletteIndex === null || paletteIndex === undefined) {
      continue;
    }
    const colour = readPaletteEntry(paletteIndex, palette, cellIndex);
    writeColour(
      sprite,
      {
        x: cellIndex % width,
        y: Math.floor(cellIndex / width),
      },
      parseColour(colour),
    );
  }
  return sprite;
};

/**
 * Copies raw RGBA pixel data into a sprite.
 * The data must contain exactly four values per pixel.
 * @param options - The dimensions and pixel data.
 * @returns The finished sprite.
 * @throws {RangeError} When the dimensions or pixel count are invalid.
 */
const spriteFromRgba = (options: RgbaGridOptions): Sprite => {
  const { height, pixels, width } = options;
  assertPositiveInteger(width, "The sprite width");
  assertPositiveInteger(height, "The sprite height");
  const expectedLength = width * height * bytesPerPixel;
  if (pixels.length !== expectedLength) {
    throw new RangeError(
      `A ${String(width)} by ${String(height)} sprite needs `
      + `${String(expectedLength)} values, but the pixel list has `
      + `${String(pixels.length)}.`,
    );
  }
  return {
    height: height,
    pixels: new Uint8ClampedArray(pixels),
    width:  width,
  };
};

export {
  createSprite,
  spriteFromColourRows,
  spriteFromPalette,
  spriteFromRgba,
  spriteFromRows,
};
