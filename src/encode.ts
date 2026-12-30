/* eslint-disable no-bitwise -- PNG chunk checksums and BMP headers are built with bitwise operations. */
/**
 * @file Universal PNG and BMP encoders that need no browser or Node built-ins.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */
import {
  alphaOffset,
  blueOffset,
  bytesPerPixel,
  greenOffset,
  redOffset,
} from "./constants.js";
import { pixelStart, readAt } from "./helpers.js";
import { renderSprite } from "./render.js";
import type {
  EncodedImage,
  EncodeOptions,
  RenderOptions,
  RenderedImage,
  Sprite,
} from "./types/index.js";

const pngSignature = [ 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A ];
const pngChunkHeaderLength = 4;
const pngChecksumLength = 4;
const pngHeaderData = [ 8, 6, 0, 0, 0 ];
const pngHeaderLength = 13;
const bmpFileHeaderLength = 14;
const bmpDibHeaderLength = 40;
const bmpHeaderLength = bmpFileHeaderLength + bmpDibHeaderLength;
const bmpBytesPerPixel = 4;
const bmpPlanes = 1;
const bmpBitsPerPixel = 32;
const crcPolynomial = 0xED_B8_83_20;
const crcInitialValue = 0xFF_FF_FF_FF;
const crcFinalXor = 0xFF_FF_FF_FF;
const crcBitCount = 8;
const crcTableSize = 256;

/**
 * Builds the lookup table used by the CRC-32 checksum.
 * @returns The table of 256 checksum values.
 */
const createCrcTable = (): Uint32Array => {
  const table = new Uint32Array(crcTableSize);
  for (let index = 0; index < crcTableSize; index = index + 1) {
    let value = index;
    for (let bit = 0; bit < crcBitCount; bit = bit + 1) {
      value = (value & 1) === 1
        ? crcPolynomial ^ (value >>> 1)
        : value >>> 1;
    }
    table[index] = value >>> 0;
  }
  return table;
};

const crcTable = createCrcTable();

/**
 * Calculates the CRC-32 checksum of some bytes.
 * @param data - The bytes to checksum.
 * @returns The checksum as an unsigned 32 bit number.
 */
const calculateCrc32 = (data: Uint8Array): number => {
  let checksum = crcInitialValue;
  for (const byte of data) {
    const tableIndex = (checksum ^ byte) & 0xFF;
    checksum = readAt(crcTable, tableIndex) ^ (checksum >>> 8);
  }
  return (checksum ^ crcFinalXor) >>> 0;
};

/**
 * Joins several byte arrays into one.
 * @param parts - The byte arrays to join.
 * @returns One array containing every part in order.
 */
const joinBytes = (
  parts: ReadonlyArray<Uint8Array<ArrayBuffer>>,
): Uint8Array<ArrayBuffer> => {
  const totalLength = parts.reduce((total, part) => {
    return total + part.length;
  }, 0);
  const joined = new Uint8Array(totalLength);
  let offset = 0;
  for (const part of parts) {
    joined.set(part, offset);
    offset = offset + part.length;
  }
  return joined;
};

/**
 * Wraps bytes in a PNG chunk with its length and CRC-32 checksum.
 * @param type - The four character chunk type.
 * @param data - The chunk payload.
 * @returns The complete chunk bytes.
 */
const createPngChunk = (
  type: string,
  data: Uint8Array<ArrayBuffer>,
): Uint8Array<ArrayBuffer> => {
  const encoder = new TextEncoder();
  const typeBytes = encoder.encode(type);
  const typeAndData = joinBytes([ typeBytes, data ]);
  const chunk = new Uint8Array(
    pngChunkHeaderLength + typeAndData.length + pngChecksumLength,
  );
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.length, false);
  chunk.set(typeAndData, pngChunkHeaderLength);
  const checksumOffset = pngChunkHeaderLength + typeAndData.length;
  view.setUint32(checksumOffset, calculateCrc32(typeAndData), false);
  return chunk;
};

/**
 * Builds the IHDR chunk describing an RGBA PNG.
 * @param width - The image width in pixels.
 * @param height - The image height in pixels.
 * @returns The complete IHDR chunk.
 */
const createPngHeader = (
  width: number,
  height: number,
): Uint8Array<ArrayBuffer> => {
  const data = new Uint8Array(pngHeaderLength);
  const view = new DataView(data.buffer);
  view.setUint32(0, width, false);
  view.setUint32(4, height, false);
  data.set(pngHeaderData, 8);
  return createPngChunk("IHDR", data);
};

/**
 * Builds the unfiltered RGBA scanlines a PNG expects.
 * @param image - The image to convert.
 * @returns The raw scanline bytes, including each row's filter byte.
 */
const buildPngScanlines = (image: RenderedImage): Uint8Array<ArrayBuffer> => {
  const bytesPerRow = image.width * bytesPerPixel;
  const scanlineLength = bytesPerRow + 1;
  const raw = new Uint8Array(scanlineLength * image.height);
  for (let y = 0; y < image.height; y = y + 1) {
    const targetStart = y * scanlineLength;
    const sourceStart = y * bytesPerRow;
    raw[targetStart] = 0;
    const row = image.pixels.subarray(
      sourceStart,
      sourceStart + bytesPerRow,
    );
    raw.set(row, targetStart + 1);
  }
  return raw;
};

/**
 * Compresses bytes with the zlib format PNG expects, using CompressionStream.
 * @param data - The bytes to compress.
 * @returns The compressed bytes.
 * @throws {Error} When the environment has no CompressionStream support.
 */
const compressWithZlib = async(
  data: Uint8Array<ArrayBuffer>,
): Promise<Uint8Array<ArrayBuffer>> => {
  if (typeof CompressionStream === "undefined") {
    throw new Error(
      "PNG encoding needs CompressionStream, which is built into "
      + "modern browsers and Node.js 18 or later.",
    );
  }
  const blob = new Blob([ data ]);
  const compressedStream = blob.stream().pipeThrough(
    new CompressionStream("deflate"),
  );
  const response = new Response(compressedStream);
  const compressed = await response.arrayBuffer();
  return new Uint8Array(compressed);
};

/**
 * Encodes a rendered image as a PNG file.
 * @param image - The image to encode.
 * @returns The PNG bytes.
 */
const encodePngImage = async(
  image: RenderedImage,
): Promise<Uint8Array<ArrayBuffer>> => {
  const header = createPngHeader(image.width, image.height);
  const compressed = await compressWithZlib(buildPngScanlines(image));
  const imageData = createPngChunk("IDAT", compressed);
  const end = createPngChunk("IEND", new Uint8Array(0));
  return joinBytes([ new Uint8Array(pngSignature), header, imageData, end ]);
};

/**
 * Writes the BMP file and DIB headers into a byte buffer.
 * @param bytes - The buffer to write into.
 * @param image - The image dimensions to record.
 * @param pixelDataLength - The size of the pixel data in bytes.
 */
const writeBmpHeader = (
  bytes: Uint8Array<ArrayBuffer>,
  image: RenderedImage,
  pixelDataLength: number,
): void => {
  const fileLength = bmpHeaderLength + pixelDataLength;
  const view = new DataView(bytes.buffer);
  view.setUint8(0, 0x42);
  view.setUint8(1, 0x4D);
  view.setUint32(2, fileLength, true);
  view.setUint32(10, bmpHeaderLength, true);
  view.setUint32(14, bmpDibHeaderLength, true);
  view.setInt32(18, image.width, true);
  view.setInt32(22, image.height, true);
  view.setUint16(26, bmpPlanes, true);
  view.setUint16(28, bmpBitsPerPixel, true);
  view.setUint32(30, 0, true);
  view.setUint32(34, pixelDataLength, true);
};

/**
 * Writes bottom-up BGRA pixels into a BMP byte buffer.
 * @param bytes - The buffer to write into.
 * @param image - The image whose pixels should be written.
 */
const writeBmpPixels = (
  bytes: Uint8Array<ArrayBuffer>,
  image: RenderedImage,
): void => {
  for (let y = 0; y < image.height; y = y + 1) {
    for (let x = 0; x < image.width; x = x + 1) {
      const sourceStart = pixelStart(image.width, x, y);
      const targetStart = bmpHeaderLength
        + ((((image.height - 1 - y) * image.width) + x) * bmpBytesPerPixel);
      const alpha = readAt(image.pixels, sourceStart + alphaOffset);
      const red = readAt(image.pixels, sourceStart + redOffset);
      const green = readAt(image.pixels, sourceStart + greenOffset);
      const blue = readAt(image.pixels, sourceStart + blueOffset);
      bytes[targetStart] = blue;
      bytes[targetStart + 1] = green;
      bytes[targetStart + 2] = red;
      bytes[targetStart + 3] = alpha;
    }
  }
};

/**
 * Encodes a rendered image as a 32 bit BMP file.
 * @param image - The image to encode.
 * @returns The BMP bytes.
 */
const encodeBmpImage = (image: RenderedImage): Uint8Array<ArrayBuffer> => {
  const pixelDataLength = image.width * image.height * bmpBytesPerPixel;
  const bytes = new Uint8Array(bmpHeaderLength + pixelDataLength);
  writeBmpHeader(bytes, image, pixelDataLength);
  writeBmpPixels(bytes, image);
  return bytes;
};

/**
 * Encodes a sprite as a PNG file.
 * Works in modern browsers and in Node.js 18 or later.
 * @param sprite - The sprite to encode.
 * @param options - Options for scaling the image.
 * @param options.scale - The number of image pixels each sprite pixel covers.
 * @returns The PNG file bytes.
 */
const toPng = async(
  sprite: Sprite,
  options?: RenderOptions,
): Promise<Uint8Array<ArrayBuffer>> => {
  return await encodePngImage(renderSprite(sprite, options));
};

/**
 * Encodes a sprite as a 32-bit BMP file.
 * Works anywhere TypeScript runs, with no dependencies.
 * @param sprite - The sprite to encode.
 * @param options - Options for scaling the image.
 * @param options.scale - The number of image pixels each sprite pixel covers.
 * @returns The BMP file bytes.
 */
const toBmp = (
  sprite: Sprite,
  options?: RenderOptions,
): Uint8Array<ArrayBuffer> => {
  return encodeBmpImage(renderSprite(sprite, options));
};

/**
 * Encodes a sprite into an image file in the chosen format.
 * @param sprite - The sprite to encode.
 * @param options - Options for encoding the sprite.
 * @param options.format - The output format, either "png" or "bmp".
 * @param options.scale - The number of image pixels each sprite pixel covers.
 * @returns The file bytes with the MIME type, extension, and dimensions.
 * @throws {Error} When the format is not supported.
 */
const encodeImage = async(
  sprite: Sprite,
  options?: EncodeOptions,
): Promise<EncodedImage> => {
  const rendered = renderSprite(sprite, options);
  const format = options?.format ?? "png";
  const supportedFormats: ReadonlyArray<string> = [ "bmp", "png" ];
  if (!supportedFormats.includes(format)) {
    throw new Error("Unsupported image format.");
  }
  if (format === "png") {
    return {
      data:      await encodePngImage(rendered),
      extension: "png",
      height:    rendered.height,
      mimeType:  "image/png",
      width:     rendered.width,
    };
  }
  return {
    data:      encodeBmpImage(rendered),
    extension: "bmp",
    height:    rendered.height,
    mimeType:  "image/bmp",
    width:     rendered.width,
  };
};

export { encodeImage, toBmp, toPng };
