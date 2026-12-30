/**
 * @file Tests for PNG and BMP encoding.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */
/* eslint-disable @typescript-eslint/consistent-type-assertions -- Invalid formats are cast to prove runtime guards. */
/* eslint-disable max-lines-per-function -- Encoding tables group related checks. */
/* eslint-disable max-nested-callbacks -- Describe and it callbacks nest by design. */

/* eslint-disable vitest/require-top-level-describe -- Shared cleanup applies to every suite. */
/* eslint-disable vitest/valid-expect -- Test expectations do not need messages. */
import { crc32, inflateSync } from "node:zlib";
import { afterEach, describe, expect, it, vi } from "vitest";
import { encodeImage, toBmp, toPng } from "../src/encode.js";
import { spriteFromColourRows } from "../src/sprite.js";
import type { ImageFormat } from "../src/types/index.js";

interface ParsedChunk {
  crcValid: boolean;
  data:     Uint8Array;
  type:     string;
}

const parsePng = (
  bytes: Uint8Array,
): { chunks: Array<ParsedChunk>; signature: Array<number> } => {
  const signature = [ ...bytes.slice(0, 8) ];
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const chunks: Array<ParsedChunk> = [];
  let offset = 8;
  while (offset < bytes.length) {
    const length = view.getUint32(offset, false);
    const type = String.fromCodePoint(...bytes.slice(offset + 4, offset + 8));
    const data = bytes.slice(offset + 8, offset + 8 + length);
    const storedCrc = view.getUint32(offset + 8 + length, false);
    const crcInput = Buffer.from(bytes.slice(offset + 4, offset + 8 + length));
    chunks.push({
      crcValid: crc32(crcInput) === storedCrc,
      data:     data,
      type:     type,
    });
    offset = offset + 12 + length;
  }
  return { chunks, signature };
};

const pngPixels = (bytes: Uint8Array): Array<number> => {
  const { chunks } = parsePng(bytes);
  const imageData = chunks.filter((chunk) => {
    return chunk.type === "IDAT";
  }).map((chunk) => {
    return Buffer.from(chunk.data);
  });
  return [ ...inflateSync(Buffer.concat(imageData)) ];
};

const twoByTwo = (): ReturnType<typeof spriteFromColourRows> => {
  return spriteFromColourRows([
    [ "#ff0000", null ],
    [ "#00ff0080", "#0000ff" ],
  ]);
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("png encoding", () => {
  it("writes a valid RGBA PNG with checksums and scanlines", async() => {
    expect.hasAssertions();
    const sprite = spriteFromColourRows([ [ "#ff0000", "#00ff00" ] ]);
    const bytes = await toPng(sprite);
    const parsed = parsePng(bytes);
    expect(parsed.signature).toStrictEqual([
      0x89,
      0x50,
      0x4E,
      0x47,
      0x0D,
      0x0A,
      0x1A,
      0x0A,
    ]);
    expect(parsed.chunks.map((chunk) => {
      return chunk.type;
    })).toStrictEqual([ "IHDR", "IDAT", "IEND" ]);
    expect(parsed.chunks.every((chunk) => {
      return chunk.crcValid;
    })).toBeTruthy();
    const header = parsed.chunks[0]?.data ?? new Uint8Array();
    const headerView = new DataView(
      header.buffer,
      header.byteOffset,
      header.byteLength,
    );
    expect(headerView.getUint32(0, false)).toBe(2);
    expect(headerView.getUint32(4, false)).toBe(1);
    expect(header.slice(8)).toStrictEqual(new Uint8Array([ 8, 6, 0, 0, 0 ]));
    expect(pngPixels(bytes)).toStrictEqual([
      0,
      255,
      0,
      0,
      255,
      0,
      255,
      0,
      255,
    ]);
  });

  it("scales the image before encoding", async() => {
    expect.hasAssertions();
    const sprite = spriteFromColourRows([ [ "#ff0000", null ] ]);
    const bytes = await toPng(sprite, { scale: 2 });
    const parsed = parsePng(bytes);
    const header = parsed.chunks[0]?.data ?? new Uint8Array();
    const headerView = new DataView(
      header.buffer,
      header.byteOffset,
      header.byteLength,
    );
    expect(headerView.getUint32(0, false)).toBe(4);
    expect(headerView.getUint32(4, false)).toBe(2);
    expect(pngPixels(bytes)).toHaveLength(34);
  });

  it("explains when CompressionStream is unavailable", async() => {
    expect.hasAssertions();
    vi.stubGlobal("CompressionStream", undefined);
    await expect(toPng(twoByTwo())).rejects.toThrow(
      "PNG encoding needs CompressionStream",
    );
  });
});

describe("bmp encoding", () => {
  it("writes a 32 bit BMP with bottom-up BGRA pixels", () => {
    expect.hasAssertions();
    const bytes = toBmp(twoByTwo());
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    expect(bytes).toHaveLength(70);
    expect(bytes[0]).toBe(0x42);
    expect(bytes[1]).toBe(0x4D);
    expect(view.getUint32(2, true)).toBe(70);
    expect(view.getUint32(10, true)).toBe(54);
    expect(view.getUint32(14, true)).toBe(40);
    expect(view.getInt32(18, true)).toBe(2);
    expect(view.getInt32(22, true)).toBe(2);
    expect(view.getUint16(26, true)).toBe(1);
    expect(view.getUint16(28, true)).toBe(32);
    expect(view.getUint32(30, true)).toBe(0);
    expect(view.getUint32(34, true)).toBe(16);
    expect(bytes.slice(54)).toStrictEqual(new Uint8Array([
      0,
      255,
      0,
      128,
      255,
      0,
      0,
      255,
      0,
      0,
      255,
      255,
      0,
      0,
      0,
      0,
    ]));
  });

  it("scales before writing the BMP", () => {
    expect.hasAssertions();
    const bytes = toBmp(twoByTwo(), { scale: 2 });
    expect(bytes).toHaveLength(54 + (4 * 4 * 4));
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    expect(view.getInt32(18, true)).toBe(4);
    expect(view.getInt32(22, true)).toBe(4);
  });
});

describe("encodeImage", () => {
  it("defaults to PNG and reports metadata", async() => {
    expect.hasAssertions();
    const encoded = await encodeImage(twoByTwo(), { scale: 2 });
    expect(encoded.extension).toBe("png");
    expect(encoded.mimeType).toBe("image/png");
    expect(encoded.width).toBe(4);
    expect(encoded.height).toBe(4);
    expect(encoded.data[0]).toBe(0x89);
  });

  it("encodes BMP with metadata", async() => {
    expect.hasAssertions();
    const encoded = await encodeImage(twoByTwo(), { format: "bmp" });
    expect(encoded.extension).toBe("bmp");
    expect(encoded.mimeType).toBe("image/bmp");
    expect(encoded.width).toBe(2);
    expect(encoded.height).toBe(2);
    expect(encoded.data[0]).toBe(0x42);
  });

  it("rejects unsupported formats", async() => {
    expect.hasAssertions();
    await expect(encodeImage(
      twoByTwo(),
      { format: "gif" as ImageFormat },
    )).rejects.toThrow("Unsupported image format.");
  });
});
