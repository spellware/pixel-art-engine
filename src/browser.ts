/**
 * @file Browser-only output helpers for canvases, ImageData, Blobs and URLs.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */
import { parseColour } from "./colour.js";
import { compositeOverBackground, renderSprite } from "./render.js";
import type {
  BlobOptions,
  BrowserRenderOptions,
  CanvasFormat,
  DataUrlOptions,
  RenderedImage,
  Sprite,
} from "./types/index.js";

const jpegFallbackBackground = "#ffffff";
const canvasMimeTypes: Readonly<Record<string, string>> = {
  jpeg: "image/jpeg",
  png:  "image/png",
  webp: "image/webp",
};

/**
 * Finds the MIME type for a canvas image format.
 * @param format - The format to look up.
 * @returns The matching MIME type.
 * @throws {Error} When the format is not supported.
 */
const canvasMimeType = (format: CanvasFormat): string => {
  const mimeType = canvasMimeTypes[format];
  if (mimeType === undefined) {
    throw new Error("Unsupported canvas image format.");
  }
  return mimeType;
};

/**
 * Checks that an optional compression quality is valid.
 * @param quality - The quality to check, if one was given.
 * @throws {RangeError} When the quality is not a number from 0 to 1.
 */
const assertValidQuality = (quality: number | undefined): void => {
  if (quality === undefined) {
    return;
  }
  const isValid = Number.isFinite(quality) && quality >= 0 && quality <= 1;
  if (!isValid) {
    throw new RangeError("The image quality must be a number from 0 to 1.");
  }
};

/**
 * Renders a sprite and applies a background when one is needed.
 * JPEG images have no transparency, so they default to a white backdrop.
 * @param sprite - The sprite to render.
 * @param options - Render options, which may include a background.
 * @param format - The target canvas format.
 * @returns The rendered image, ready for a canvas.
 */
const prepareBrowserImage = (
  sprite: Sprite,
  options: BlobOptions | undefined,
  format: CanvasFormat,
): RenderedImage => {
  const rendered = renderSprite(sprite, options);
  const fallbackBackground = format === "jpeg"
    ? jpegFallbackBackground
    : undefined;
  const background = options?.background ?? fallbackBackground;
  return background === undefined
    ? rendered
    : compositeOverBackground(rendered, parseColour(background));
};

/**
 * Wraps rendered pixels in an ImageData object.
 * @param image - The pixels and dimensions to wrap.
 * @returns The ImageData, ready to draw or inspect.
 * @throws {Error} When the environment has no ImageData support.
 */
const createImageDataFrom = (image: RenderedImage): ImageData => {
  if (typeof ImageData === "undefined") {
    throw new Error(
      "Creating ImageData requires a browser environment. "
      + "On a server, use renderSprite instead.",
    );
  }
  return new ImageData(
    new Uint8ClampedArray(image.pixels),
    image.width,
    image.height,
  );
};

/**
 * Creates a browser canvas holding the rendered image.
 * @param image - The pixels and dimensions to draw.
 * @returns The canvas element.
 * @throws {Error} When the environment has no document or 2D canvas support.
 */
const createCanvasFrom = (image: RenderedImage): HTMLCanvasElement => {
  if (typeof document === "undefined") {
    throw new Error(
      "Creating a canvas requires a browser environment. "
      + "On a server, use toPng or toBmp instead.",
    );
  }
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext("2d");
  if (context === null) {
    throw new Error("This browser cannot draw 2D canvas graphics.");
  }
  context.putImageData(createImageDataFrom(image), 0, 0);
  return canvas;
};

/**
 * Renders a sprite onto a new canvas.
 * @param sprite - The sprite to draw.
 * @param options - Options for rendering the sprite.
 * @param options.scale - The number of image pixels each sprite pixel covers.
 * @param options.background - A colour to place behind transparent pixels.
 * @returns A canvas holding the sprite.
 * @throws {Error} When called outside a browser or when 2D canvas graphics
 * are unavailable.
 */
const toCanvas = (
  sprite: Sprite,
  options?: BrowserRenderOptions,
): HTMLCanvasElement => {
  return createCanvasFrom(prepareBrowserImage(sprite, options, "png"));
};

/**
 * Renders a sprite into ImageData.
 * @param sprite - The sprite to draw.
 * @param options - Options for rendering the sprite.
 * @param options.scale - The number of image pixels each sprite pixel covers.
 * @param options.background - A colour to place behind transparent pixels.
 * @returns The RGBA pixel data in a browser ImageData object.
 * @throws {Error} When called outside a browser.
 */
const toImageData = (
  sprite: Sprite,
  options?: BrowserRenderOptions,
): ImageData => {
  return createImageDataFrom(prepareBrowserImage(sprite, options, "png"));
};

/**
 * Encodes a sprite into a browser Blob in the chosen format.
 * @param sprite - The sprite to encode.
 * @param options - Options for encoding the sprite.
 * @param options.format - The output format, defaulting to PNG.
 * @param options.scale - The number of image pixels each sprite pixel covers.
 * @param options.quality - The compression quality from 0 to 1.
 * @param options.background - A colour to place behind transparent pixels.
 * @returns A promise that resolves to the encoded file.
 * @throws {Error} When called outside a browser or when encoding fails.
 * @throws {RangeError} When the quality is not a number from 0 to 1.
 */
const toBlob = async(
  sprite: Sprite,
  options?: BlobOptions,
): Promise<Blob> => {
  const format = options?.format ?? "png";
  const mimeType = canvasMimeType(format);
  assertValidQuality(options?.quality);
  const canvas = createCanvasFrom(
    prepareBrowserImage(sprite, options, format),
  );
  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob === null) {
        reject(new Error("The browser could not create the image file."));
      } else {
        resolve(blob);
      }
    }, mimeType, options?.quality);
  });
};

/**
 * Encodes a sprite into a data URL in the chosen format.
 * @param sprite - The sprite to encode.
 * @param options - Options for encoding the sprite.
 * @param options.format - The output format, defaulting to PNG.
 * @param options.scale - The number of image pixels each sprite pixel covers.
 * @param options.quality - The compression quality from 0 to 1.
 * @param options.background - A colour to place behind transparent pixels.
 * @returns A data URL, such as data:image/png;base64,....
 * @throws {Error} When called outside a browser or when encoding fails.
 * @throws {RangeError} When the quality is not a number from 0 to 1.
 */
const toDataUrl = (
  sprite: Sprite,
  options?: DataUrlOptions,
): string => {
  const format = options?.format ?? "png";
  const mimeType = canvasMimeType(format);
  assertValidQuality(options?.quality);
  const canvas = createCanvasFrom(
    prepareBrowserImage(sprite, options, format),
  );
  const dataUrl = canvas.toDataURL(mimeType, options?.quality);
  if (dataUrl === "data:," || dataUrl.length === 0) {
    throw new Error("The browser could not encode the image.");
  }
  return dataUrl;
};

export { toBlob, toCanvas, toDataUrl, toImageData };
