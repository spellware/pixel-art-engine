/**
 * @file Tests for browser canvas and image output helpers.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */
/* eslint-disable @typescript-eslint/consistent-type-assertions -- Fake browser objects need narrowed casts. */
/* eslint-disable max-lines-per-function -- Browser doubles group related checks. */
/* eslint-disable max-nested-callbacks -- Describe and it callbacks nest by design. */
/* eslint-disable stylistic/max-len -- Browser doubles read better unwrapped. */
/* eslint-disable vitest/require-top-level-describe -- Shared cleanup applies to every suite. */
/* eslint-disable vitest/valid-expect -- Test expectations do not need messages. */
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  toBlob,
  toCanvas,
  toDataUrl,
  toImageData,
} from "../src/browser.js";
import { spriteFromColourRows } from "../src/sprite.js";

interface FakeCanvasOptions {
  blob?:      Blob | null;
  context?:   FakeContext | null;
  dataUrl?:   string;
  toBlob?:    ReturnType<typeof vi.fn>;
  toDataUrl?: ReturnType<typeof vi.fn>;
}

interface FakeCanvas {
  context:    FakeContext | null;
  getContext: ReturnType<typeof vi.fn>;
  height:     number;
  toBlob:     ReturnType<typeof vi.fn>;
  toDataURL:  ReturnType<typeof vi.fn>;
  width:      number;
}

interface FakeContext {
  putImageData: ReturnType<typeof vi.fn>;
}

interface FakeImageData {
  data:   Uint8ClampedArray;
  height: number;
  width:  number;
}

const sampleSprite = (): ReturnType<typeof spriteFromColourRows> => {
  return spriteFromColourRows([ [ "#ff0000", null ] ]);
};

const createFakeCanvas = (options: FakeCanvasOptions = {}): FakeCanvas => {
  const context = options.context === undefined
    ? { putImageData: vi.fn() }
    : options.context;
  return {
    context:    context,
    getContext: vi.fn(() => {
      return context;
    }),
    height: 0,
    toBlob: options.toBlob ?? vi.fn(
      (callback: (blob: Blob | null) => void) => {
        callback(options.blob === undefined
          ? new Blob([ "png" ], { type: "image/png" })
          : options.blob);
      },
    ),
    toDataURL: options.toDataUrl ?? vi.fn(() => {
      return options.dataUrl ?? "data:image/png;base64,AAAA";
    }),
    width: 0,
  };
};

const mockBrowser = (canvas: FakeCanvas): void => {
  vi.stubGlobal("document", {
    createElement: vi.fn(() => {
      return canvas;
    }),
  });
  class MockImageData implements FakeImageData {
    public constructor(
      public data: Uint8ClampedArray,
      public width: number,
      public height: number,
    ) {}
  }
  vi.stubGlobal("ImageData", MockImageData);
};

const capturedImageData = (canvas: FakeCanvas): FakeImageData | undefined => {
  const calls = canvas.context?.putImageData.mock.calls ?? [];
  return calls[0]?.[0] as FakeImageData | undefined;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("toCanvas", () => {
  it("draws the sprite onto a canvas", () => {
    expect.hasAssertions();
    const canvas = createFakeCanvas();
    mockBrowser(canvas);
    const result = toCanvas(sampleSprite(), { scale: 2 });
    expect(result).toBe(canvas);
    expect(canvas.width).toBe(4);
    expect(canvas.height).toBe(2);
    const image = capturedImageData(canvas);
    expect(image?.width).toBe(4);
    expect(image?.height).toBe(2);
    expect([ ...image?.data ?? [] ].slice(0, 4)).toStrictEqual([
      255,
      0,
      0,
      255,
    ]);
  });

  it("applies a background colour when given", () => {
    expect.hasAssertions();
    const canvas = createFakeCanvas();
    mockBrowser(canvas);
    toCanvas(sampleSprite(), { background: "#0000ff" });
    const image = capturedImageData(canvas);
    expect([ ...image?.data ?? [] ].slice(4, 8)).toStrictEqual([
      0,
      0,
      255,
      255,
    ]);
  });

  it("explains when there is no browser or 2D context", () => {
    expect.hasAssertions();
    expect(() => {
      return toCanvas(sampleSprite());
    }).toThrow("Creating a canvas requires a browser environment.");
    const canvas = createFakeCanvas({ context: null });
    mockBrowser(canvas);
    expect(() => {
      return toCanvas(sampleSprite());
    }).toThrow("This browser cannot draw 2D canvas graphics.");
  });
});

describe("toImageData", () => {
  it("returns browser ImageData with optional background", () => {
    expect.hasAssertions();
    vi.stubGlobal("ImageData", undefined);
    expect(() => {
      return toImageData(sampleSprite());
    }).toThrow("Creating ImageData requires a browser environment.");
    const canvas = createFakeCanvas();
    mockBrowser(canvas);
    const image = toImageData(sampleSprite(), { background: null });
    expect(image.width).toBe(2);
    expect(image.height).toBe(1);
    expect([ ...image.data ]).toStrictEqual([ 255, 0, 0, 255, 0, 0, 0, 0 ]);
  });
});

describe("toBlob", () => {
  it("encodes PNG, JPEG and WebP blobs", async() => {
    expect.hasAssertions();
    const canvas = createFakeCanvas();
    mockBrowser(canvas);
    const png = await toBlob(sampleSprite());
    expect(png).toBeInstanceOf(Blob);
    expect(canvas.toBlob).toHaveBeenCalledWith(
      expect.any(Function),
      "image/png",
      undefined,
    );
    await toBlob(sampleSprite(), { format: "webp", quality: 0.5 });
    expect(canvas.toBlob).toHaveBeenLastCalledWith(
      expect.any(Function),
      "image/webp",
      0.5,
    );
  });

  it("uses a white backdrop for JPEG and honours explicit backgrounds", async() => {
    expect.hasAssertions();
    const canvas = createFakeCanvas();
    mockBrowser(canvas);
    await toBlob(sampleSprite(), { format: "jpeg" });
    const jpegImage = capturedImageData(canvas);
    expect([ ...jpegImage?.data ?? [] ].slice(4, 8)).toStrictEqual([
      255,
      255,
      255,
      255,
    ]);
    const nextCanvas = createFakeCanvas();
    mockBrowser(nextCanvas);
    await toBlob(sampleSprite(), {
      background: "#00ff00",
      format:     "png",
    });
    const customImage = capturedImageData(nextCanvas);
    expect([ ...customImage?.data ?? [] ].slice(4, 8)).toStrictEqual([
      0,
      255,
      0,
      255,
    ]);
  });

  it("rejects bad quality, formats and failed encoding", async() => {
    expect.hasAssertions();
    const canvas = createFakeCanvas();
    mockBrowser(canvas);
    await expect(toBlob(
      sampleSprite(),
      { quality: -1 },
    )).rejects.toThrow("The image quality must be a number from 0 to 1.");
    await expect(toBlob(
      sampleSprite(),
      { quality: 2 },
    )).rejects.toThrow("The image quality must be a number from 0 to 1.");
    await expect(toBlob(
      sampleSprite(),
      { quality: Number.NaN },
    )).rejects.toThrow("The image quality must be a number from 0 to 1.");
    await expect(toBlob(
      sampleSprite(),
      { format: "gif" as "png" },
    )).rejects.toThrow("Unsupported canvas image format.");
    const failing = createFakeCanvas({ blob: null });
    mockBrowser(failing);
    await expect(toBlob(sampleSprite())).rejects.toThrow(
      "The browser could not create the image file.",
    );
  });
});

describe("toDataUrl", () => {
  it("returns data URLs and forwards format and quality", () => {
    expect.hasAssertions();
    const canvas = createFakeCanvas({ dataUrl: "data:image/jpeg;base64,BBBB" });
    mockBrowser(canvas);
    const url = toDataUrl(sampleSprite(), {
      background: "#000000",
      format:     "jpeg",
      quality:    0.75,
    });
    expect(url).toBe("data:image/jpeg;base64,BBBB");
    expect(canvas.toDataURL).toHaveBeenCalledWith("image/jpeg", 0.75);
  });

  it("rejects bad input and failed encoding", () => {
    expect.hasAssertions();
    const canvas = createFakeCanvas({ dataUrl: "data:," });
    mockBrowser(canvas);
    expect(() => {
      return toDataUrl(sampleSprite(), { quality: 3 });
    }).toThrow("The image quality must be a number from 0 to 1.");
    expect(() => {
      return toDataUrl(sampleSprite(), { format: "gif" as "png" });
    }).toThrow("Unsupported canvas image format.");
    expect(() => {
      return toDataUrl(sampleSprite());
    }).toThrow("The browser could not encode the image.");
    const empty = createFakeCanvas({ dataUrl: "" });
    mockBrowser(empty);
    expect(() => {
      return toDataUrl(sampleSprite());
    }).toThrow("The browser could not encode the image.");
  });
});
