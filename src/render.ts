/**
 * @file Renders sprites to flat RGBA image data and composites backgrounds.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */
import { scaleSprite } from "./compose.js";
import {
  alphaOffset,
  blueOffset,
  bytesPerPixel,
  greenOffset,
  maximumChannelValue,
  redOffset,
} from "./constants.js";
import { readAt } from "./helpers.js";
import type {
  RenderedImage,
  RenderOptions,
  Rgba,
  Sprite,
} from "./types/index.js";

/**
 * Enlarges a sprite into flat RGBA image data.
 * @param sprite - The sprite to render.
 * @param options - Settings for how far the image should be scaled.
 * @param options.scale - How many image pixels each sprite pixel covers.
 * @returns The image dimensions and RGBA pixel data.
 */
const renderSprite = (
  sprite: Sprite,
  options?: RenderOptions,
): RenderedImage => {
  const scale = options?.scale ?? 1;
  return scaleSprite(sprite, scale);
};

/**
 * Composites an image over a background colour, keeping any transparency
 * that remains when the background itself is partly transparent.
 * @param image - The image to place on top.
 * @param background - The colour to place behind it.
 * @returns A new image with the background applied.
 */
const compositeOverBackground = (
  image: RenderedImage,
  background: Rgba,
): RenderedImage => {
  const pixels = new Uint8ClampedArray(image.pixels.length);
  const backgroundAlpha = background.alpha / maximumChannelValue;
  const pixelCount = image.pixels.length;
  for (let start = 0; start < pixelCount; start = start + bytesPerPixel) {
    const sourceAlpha
      = readAt(image.pixels, start + alphaOffset) / maximumChannelValue;
    const combinedAlpha = sourceAlpha + (backgroundAlpha * (1 - sourceAlpha));
    if (combinedAlpha === 0) {
      continue;
    }
    const backgroundWeight = backgroundAlpha * (1 - sourceAlpha);
    const blend = (
      sourceChannel: number,
      backgroundChannel: number,
    ): number => {
      const weighted = (sourceChannel * sourceAlpha)
        + (backgroundChannel * backgroundWeight);
      return Math.round(weighted / combinedAlpha);
    };
    pixels[start + redOffset] = blend(
      readAt(image.pixels, start + redOffset),
      background.red,
    );
    pixels[start + greenOffset] = blend(
      readAt(image.pixels, start + greenOffset),
      background.green,
    );
    pixels[start + blueOffset] = blend(
      readAt(image.pixels, start + blueOffset),
      background.blue,
    );
    pixels[start + alphaOffset] = Math.round(
      combinedAlpha * maximumChannelValue,
    );
  }
  return {
    height: image.height,
    pixels: pixels,
    width:  image.width,
  };
};

export { compositeOverBackground, renderSprite };
