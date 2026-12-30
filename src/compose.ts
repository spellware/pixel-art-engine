/**
 * @file Sprite composition and transformation helpers.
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
  transparentAlpha,
} from "./constants.js";
import {
  assertInteger,
  assertPositiveInteger,
  pixelStart,
  readAt,
} from "./helpers.js";
import { createSprite } from "./sprite.js";
import type {
  ColourInput,
  FlipDirection,
  OutlineOptions,
  Point,
  Rgba,
  Sprite,
} from "./types/index.js";

const orthogonalOffsets: ReadonlyArray<Point> = [
  { x: -1, y: 0 },
  { x: 1, y: 0 },
  { x: 0, y: -1 },
  { x: 0, y: 1 },
];
const diagonalOffsets: ReadonlyArray<Point> = [
  { x: -1, y: -1 },
  { x: -1, y: 1 },
  { x: 1, y: -1 },
  { x: 1, y: 1 },
];
const flipDirections = new Set<FlipDirection>([ "horizontal", "vertical" ]);

interface PixelCopy {
  source:      Uint8ClampedArray<ArrayBuffer>;
  sourceStart: number;
  target:      Uint8ClampedArray<ArrayBuffer>;
  targetStart: number;
}

/**
 * Copies one pixel between two RGBA buffers.
 * @param copy - The source and target positions to copy between.
 */
const copyPixel = (copy: PixelCopy): void => {
  const { source, sourceStart, target, targetStart } = copy;
  target.set(
    source.subarray(sourceStart, sourceStart + bytesPerPixel),
    targetStart,
  );
};

/**
 * Lays one sprite on top of another, skipping transparent pixels.
 * Neither sprite is changed. Pixels outside the base are dropped.
 * @param base - The sprite underneath.
 * @param top - The sprite to lay on top.
 * @param offset - Where the top-left corner of the top sprite lands.
 * @returns A new sprite with the two combined.
 * @throws {RangeError} When either offset value is not a whole number.
 */
const pasteSprite = (
  base: Sprite,
  top: Sprite,
  offset?: Point,
): Sprite => {
  const resolvedOffset = offset ?? { x: 0, y: 0 };
  assertInteger(resolvedOffset.x, "The horizontal offset");
  assertInteger(resolvedOffset.y, "The vertical offset");
  const pixels = new Uint8ClampedArray(base.pixels);
  for (let y = 0; y < top.height; y = y + 1) {
    for (let x = 0; x < top.width; x = x + 1) {
      const sourceStart = pixelStart(top.width, x, y);
      if (readAt(top.pixels, sourceStart + alphaOffset) === transparentAlpha) {
        continue;
      }
      const targetX = x + resolvedOffset.x;
      const targetY = y + resolvedOffset.y;
      const inside = targetX >= 0
        && targetX < base.width
        && targetY >= 0
        && targetY < base.height;
      if (inside) {
        copyPixel({
          source:      top.pixels,
          sourceStart: sourceStart,
          target:      pixels,
          targetStart: pixelStart(base.width, targetX, targetY),
        });
      }
    }
  }
  return {
    height: base.height,
    pixels: pixels,
    width:  base.width,
  };
};

/**
 * Flips a sprite left to right or top to bottom.
 * @param sprite - The sprite to flip.
 * @param direction - Which way to flip. Defaults to horizontal.
 * @returns A new flipped sprite.
 * @throws {Error} When the direction is not horizontal or vertical.
 */
const flipSprite = (
  sprite: Sprite,
  direction: FlipDirection = "horizontal",
): Sprite => {
  if (!flipDirections.has(direction)) {
    throw new Error("The flip direction must be horizontal or vertical.");
  }
  const flipped = createSprite(sprite.width, sprite.height);
  for (let y = 0; y < sprite.height; y = y + 1) {
    for (let x = 0; x < sprite.width; x = x + 1) {
      const targetX = direction === "horizontal"
        ? sprite.width - 1 - x
        : x;
      const targetY = direction === "vertical"
        ? sprite.height - 1 - y
        : y;
      copyPixel({
        source:      sprite.pixels,
        sourceStart: pixelStart(sprite.width, x, y),
        target:      flipped.pixels,
        targetStart: pixelStart(sprite.width, targetX, targetY),
      });
    }
  }
  return flipped;
};

/**
 * Enlarges a sprite by a whole number without blurring it.
 * @param sprite - The sprite to enlarge.
 * @param scale - The number of pixels each sprite pixel covers along one
 * side.
 * @returns A new sprite that is larger.
 * @throws {RangeError} When scale is not a positive whole number.
 */
const scaleSprite = (sprite: Sprite, scale = 1): Sprite => {
  assertPositiveInteger(scale, "The scale");
  const scaled = createSprite(sprite.width * scale, sprite.height * scale);
  for (let y = 0; y < scaled.height; y = y + 1) {
    for (let x = 0; x < scaled.width; x = x + 1) {
      const sourceX = Math.floor(x / scale);
      const sourceY = Math.floor(y / scale);
      copyPixel({
        source:      sprite.pixels,
        sourceStart: pixelStart(sprite.width, sourceX, sourceY),
        target:      scaled.pixels,
        targetStart: pixelStart(scaled.width, x, y),
      });
    }
  }
  return scaled;
};

/**
 * Checks whether a position lies inside a sprite.
 * @param sprite - The sprite to check against.
 * @param point - The column and row to check.
 * @returns True when the position is inside the sprite.
 */
const isInsideSprite = (sprite: Sprite, point: Point): boolean => {
  return point.x >= 0
    && point.y >= 0
    && point.x < sprite.width
    && point.y < sprite.height;
};

/**
 * Looks for an opaque neighbour around a pixel.
 * @param sprite - The sprite to search.
 * @param point - The column and row of the pixel.
 * @param offsets - The neighbouring positions to inspect.
 * @returns True when any inspected neighbour has visible pixels.
 */
const hasFilledNeighbour = (
  sprite: Sprite,
  point: Point,
  offsets: ReadonlyArray<Point>,
): boolean => {
  return offsets.some((offset) => {
    const neighbour = {
      x: point.x + offset.x,
      y: point.y + offset.y,
    };
    if (!isInsideSprite(sprite, neighbour)) {
      return false;
    }
    const start = pixelStart(sprite.width, neighbour.x, neighbour.y);
    return readAt(sprite.pixels, start + alphaOffset) !== transparentAlpha;
  });
};

/**
 * Writes a colour into one pixel of a sprite buffer.
 * @param pixels - The RGBA buffer to change.
 * @param start - The index of the pixel's red channel.
 * @param colour - The colour to write.
 */
const writePixelColour = (
  pixels: Uint8ClampedArray<ArrayBuffer>,
  start: number,
  colour: Rgba,
): void => {
  pixels[start + redOffset] = colour.red;
  pixels[start + greenOffset] = colour.green;
  pixels[start + blueOffset] = colour.blue;
  pixels[start + alphaOffset] = colour.alpha;
};

/**
 * Surrounds every filled shape with a one-pixel outline.
 * Only transparent pixels next to a filled pixel receive the outline colour.
 * @param sprite - The sprite whose shape should be outlined.
 * @param colour - The colour to draw around the shape.
 * @param options - Settings for which neighbours count.
 * @returns A new sprite with the outline added.
 */
const outlineSprite = (
  sprite: Sprite,
  colour: ColourInput,
  options?: OutlineOptions,
): Sprite => {
  const outline = parseColour(colour);
  const offsets = options?.diagonals === true
    ? [ ...orthogonalOffsets, ...diagonalOffsets ]
    : orthogonalOffsets;
  const result: Sprite = {
    height: sprite.height,
    pixels: new Uint8ClampedArray(sprite.pixels),
    width:  sprite.width,
  };
  for (let y = 0; y < sprite.height; y = y + 1) {
    for (let x = 0; x < sprite.width; x = x + 1) {
      const start = pixelStart(sprite.width, x, y);
      const alpha = readAt(sprite.pixels, start + alphaOffset);
      if (alpha !== transparentAlpha) {
        continue;
      }
      if (hasFilledNeighbour(sprite, { x, y }, offsets)) {
        writePixelColour(result.pixels, start, outline);
      }
    }
  }
  return result;
};

export {
  flipSprite,
  outlineSprite,
  pasteSprite,
  scaleSprite,
};
