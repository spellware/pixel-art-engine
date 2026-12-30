/**
 * @file Browser rendering tests driven by Playwright in Chromium.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */
/* eslint-disable @typescript-eslint/consistent-type-assertions -- The browser bundle is read from globalThis. */
/* eslint-disable max-lines -- Browser scenarios share one test harness. */
/* eslint-disable max-lines-per-function -- Browser scenarios group related checks. */
/* eslint-disable max-nested-callbacks -- Describe, test and browser callbacks nest by design. */
/* eslint-disable max-statements -- Browser scenarios assert several pixel samples. */
/* eslint-disable no-undef -- Browser globals inside page.evaluate callbacks are provided by Chromium. */
/* eslint-disable playwright/valid-expect -- Test expectations do not need messages. */
/* eslint-disable unicorn/consistent-function-scoping -- Browser helpers run inside page.evaluate callbacks. */
/* eslint-disable stylistic/max-len -- Expected pixel tables read better unwrapped. */
/* eslint-disable unicorn/no-useless-spread -- Typed array slices are spread into plain arrays for page.evaluate. */
import { expect, test, type Page } from "@playwright/test";
import { build } from "esbuild";
import { toPreviewHtml } from "../src/preview.js";
import { spriteFromColourRows } from "../src/sprite.js";

interface BrowserEngine {
  spriteFromColourRows: (rows: Array<Array<string | null>>) => unknown;
  toBlob: (
    sprite: unknown,
    options?: { background?: string; format?: string; quality?: number; scale?: number },
  ) => Promise<Blob>;
  toCanvas: (
    sprite: unknown,
    options?: { background?: string; scale?: number },
  ) => HTMLCanvasElement;
  toDataUrl: (
    sprite: unknown,
    options?: { background?: string; format?: string; quality?: number; scale?: number },
  ) => string;
  toImageData: (
    sprite: unknown,
    options?: { background?: string; scale?: number },
  ) => ImageData;
  toPng: (
    sprite: unknown,
    options?: { scale?: number },
  ) => Promise<Uint8Array>;
}

interface CanvasSamples {
  defaultCanvas: {
    height:      number;
    redPixel:    Array<number>;
    transparent: Array<number>;
    width:       number;
  };
  scaledCanvas: {
    blended:   Array<number>;
    blue:      Array<number>;
    crispEdge: Array<number>;
    height:    number;
    red:       Array<number>;
    tagName:   string;
    white:     Array<number>;
    width:     number;
  };
}

interface ImageDataSamples {
  background: {
    blended:    Array<number>;
    byteLength: number;
    height:     number;
    isClamped:  boolean;
    red:        Array<number>;
    width:      number;
    white:      Array<number>;
  };
  plain: {
    height:           number;
    transparentAlpha: number;
    width:            number;
  };
}

interface BlobSamples {
  dataUrl: {
    loaded: boolean;
    prefix: boolean;
  };
  jpeg: {
    height: number;
    red:    Array<number>;
    size:   number;
    type:   string;
    white:  Array<number>;
    width:  number;
  };
  png: {
    height:      number;
    red:         Array<number>;
    size:        number;
    transparent: Array<number>;
    type:        string;
    width:       number;
  };
  webp: {
    height: number;
    type:   string;
    width:  number;
  };
}

interface PngBytesSamples {
  height:      number;
  length:      number;
  red:         Array<number>;
  signature:   Array<number>;
  transparent: Array<number>;
  width:       number;
}

const buildBrowserBundle = async(): Promise<string> => {
  const result = await build({
    bundle:      true,
    entryPoints: [ "src/index.ts" ],
    format:      "iife",
    globalName:  "PixelArtEngine",
    platform:    "browser",
    target:      "es2022",
    write:       false,
  });
  const [ output ] = result.outputFiles;
  if (output === undefined) {
    throw new Error("esbuild produced no browser bundle.");
  }
  return output.text;
};

const browserBundleCache: { promise: Promise<string> | undefined } = {
  promise: undefined,
};

const loadBrowserBundle = async(page: Page): Promise<void> => {
  browserBundleCache.promise = browserBundleCache.promise
    ?? buildBrowserBundle();
  const script = await browserBundleCache.promise;
  await page.setContent("<!doctype html><html><body></body></html>");
  await page.addScriptTag({ content: script });
};

const readCanvasSamples = async(page: Page): Promise<CanvasSamples> => {
  return await page.evaluate(() => {
    const engine = (globalThis as unknown as Record<string, BrowserEngine>)[
      "PixelArtEngine"
    ];
    const sprite = engine.spriteFromColourRows([
      [ "#ff0000", null ],
      [ "#0000ff", "#00ff0080" ],
    ]);
    const readPixel = (
      pixels: Uint8ClampedArray,
      width: number,
      position: { x: number; y: number },
    ): Array<number> => {
      const start = (position.y * width + position.x) * 4;
      return [ ...pixels.slice(start, start + 4) ];
    };
    const defaultCanvas = engine.toCanvas(sprite);
    const defaultContext = defaultCanvas.getContext("2d");
    if (defaultContext === null) {
      throw new Error("The browser could not create a 2D context.");
    }
    const defaultPixels = defaultContext.getImageData(
      0,
      0,
      defaultCanvas.width,
      defaultCanvas.height,
    ).data;
    const scaledCanvas = engine.toCanvas(sprite, {
      background: "#ffffff",
      scale:      2,
    });
    const scaledContext = scaledCanvas.getContext("2d");
    if (scaledContext === null) {
      throw new Error("The browser could not create a 2D context.");
    }
    const scaledPixels = scaledContext.getImageData(
      0,
      0,
      scaledCanvas.width,
      scaledCanvas.height,
    ).data;
    const scaledWidth = scaledCanvas.width;
    return {
      defaultCanvas: {
        height:      defaultCanvas.height,
        redPixel:    readPixel(defaultPixels, defaultCanvas.width, { x: 0, y: 0 }),
        transparent: readPixel(defaultPixels, defaultCanvas.width, { x: 1, y: 0 }),
        width:       defaultCanvas.width,
      },
      scaledCanvas: {
        blended:   readPixel(scaledPixels, scaledWidth, { x: 2, y: 2 }),
        blue:      readPixel(scaledPixels, scaledWidth, { x: 0, y: 2 }),
        crispEdge: readPixel(scaledPixels, scaledWidth, { x: 1, y: 1 }),
        height:    scaledCanvas.height,
        red:       readPixel(scaledPixels, scaledWidth, { x: 0, y: 0 }),
        tagName:   scaledCanvas.tagName,
        white:     readPixel(scaledPixels, scaledWidth, { x: 2, y: 0 }),
        width:     scaledWidth,
      },
    };
  });
};

const readImageDataSamples = async(page: Page): Promise<ImageDataSamples> => {
  return await page.evaluate(() => {
    const engine = (globalThis as unknown as Record<string, BrowserEngine>)[
      "PixelArtEngine"
    ];
    const sprite = engine.spriteFromColourRows([
      [ "#ff0000", null ],
      [ "#0000ff", "#00ff0080" ],
    ]);
    const plain = engine.toImageData(sprite);
    const image = engine.toImageData(sprite, {
      background: "#ffffff",
      scale:      2,
    });
    return {
      background: {
        blended:    [ ...image.data.slice(40, 44) ],
        byteLength: image.data.length,
        height:     image.height,
        isClamped:  image.data instanceof Uint8ClampedArray,
        red:        [ ...image.data.slice(0, 4) ],
        white:      [ ...image.data.slice(8, 12) ],
        width:      image.width,
      },
      plain: {
        height:           plain.height,
        transparentAlpha: plain.data[7] ?? -1,
        width:            plain.width,
      },
    };
  });
};

const readBlobSamples = async(page: Page): Promise<BlobSamples> => {
  return await page.evaluate(async() => {
    const engine = (globalThis as unknown as Record<string, BrowserEngine>)[
      "PixelArtEngine"
    ];
    const sprite = engine.spriteFromColourRows([
      [ "#ff0000", null ],
      [ "#0000ff", "#00ff0080" ],
    ]);
    const decode = async(
      blob: Blob,
    ): Promise<{ height: number; pixels: Array<number>; width: number }> => {
      const bitmap = await createImageBitmap(blob);
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const context = canvas.getContext("2d");
      if (context === null) {
        throw new Error("The browser could not create an offscreen context.");
      }
      context.drawImage(bitmap, 0, 0);
      const pixels = context.getImageData(
        0,
        0,
        bitmap.width,
        bitmap.height,
      ).data;
      return {
        height: bitmap.height,
        pixels: [ ...pixels ],
        width:  bitmap.width,
      };
    };
    const pngBlob = await engine.toBlob(sprite, { format: "png", scale: 2 });
    const png = await decode(pngBlob);
    const jpegBlob = await engine.toBlob(sprite, {
      format: "jpeg",
      scale:  4,
    });
    const jpeg = await decode(jpegBlob);
    const webpBlob = await engine.toBlob(sprite, { format: "webp" });
    const webp = await decode(webpBlob);
    const dataUrl = engine.toDataUrl(sprite, { format: "png", scale: 2 });
    const loaded = await new Promise<boolean>((resolve, reject) => {
      const image = new Image();
      image.addEventListener("load", () => {
        resolve(image.naturalWidth === 4 && image.naturalHeight === 4);
      });
      image.addEventListener("error", () => {
        reject(new Error("The data URL could not be decoded."));
      });
      image.src = dataUrl;
    });
    return {
      dataUrl: {
        loaded: loaded,
        prefix: dataUrl.startsWith("data:image/png;base64,"),
      },
      jpeg: {
        height: jpeg.height,
        red:    jpeg.pixels.slice(36, 40),
        size:   jpegBlob.size,
        type:   jpegBlob.type,
        white:  jpeg.pixels.slice(52, 56),
        width:  jpeg.width,
      },
      png: {
        height:      png.height,
        red:         png.pixels.slice(0, 4),
        size:        pngBlob.size,
        transparent: png.pixels.slice(8, 12),
        type:        pngBlob.type,
        width:       png.width,
      },
      webp: {
        height: webp.height,
        type:   webpBlob.type,
        width:  webp.width,
      },
    };
  });
};

const readPngBytesSamples = async(page: Page): Promise<PngBytesSamples> => {
  return await page.evaluate(async() => {
    const engine = (globalThis as unknown as Record<string, BrowserEngine>)[
      "PixelArtEngine"
    ];
    const sprite = engine.spriteFromColourRows([
      [ "#ff0000", null ],
      [ "#0000ff", "#00ff0080" ],
    ]);
    const bytes = await engine.toPng(sprite, { scale: 2 });
    const blob = new Blob([ bytes ], { type: "image/png" });
    const bitmap = await createImageBitmap(blob);
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const context = canvas.getContext("2d");
    if (context === null) {
      throw new Error("The browser could not create an offscreen context.");
    }
    context.drawImage(bitmap, 0, 0);
    const pixels = context.getImageData(
      0,
      0,
      bitmap.width,
      bitmap.height,
    ).data;
    return {
      height:      bitmap.height,
      length:      bytes.length,
      red:         [ ...pixels.slice(0, 4) ],
      signature:   [ ...bytes.slice(0, 8) ],
      transparent: [ ...pixels.slice(8, 12) ],
      width:       bitmap.width,
    };
  });
};

test.describe("browser rendering", () => {
  test.beforeEach(async({ page }) => {
    await loadBrowserBundle(page);
  });

  test("draws sprites onto a canvas with crisp scaling and backgrounds", async({ page }) => {
    const samples = await readCanvasSamples(page);
    expect(samples.scaledCanvas.tagName).toBe("CANVAS");
    expect(samples.scaledCanvas.width).toBe(4);
    expect(samples.scaledCanvas.height).toBe(4);
    expect(samples.scaledCanvas.red).toStrictEqual([ 255, 0, 0, 255 ]);
    expect(samples.scaledCanvas.crispEdge).toStrictEqual([ 255, 0, 0, 255 ]);
    expect(samples.scaledCanvas.white).toStrictEqual([ 255, 255, 255, 255 ]);
    expect(samples.scaledCanvas.blue).toStrictEqual([ 0, 0, 255, 255 ]);
    expect(samples.scaledCanvas.blended).toStrictEqual([ 127, 255, 127, 255 ]);
    expect(samples.defaultCanvas.width).toBe(2);
    expect(samples.defaultCanvas.height).toBe(2);
    expect(samples.defaultCanvas.redPixel).toStrictEqual([ 255, 0, 0, 255 ]);
    expect(samples.defaultCanvas.transparent).toStrictEqual([ 0, 0, 0, 0 ]);
  });

  test("returns ImageData with the rendered pixels", async({ page }) => {
    const samples = await readImageDataSamples(page);
    expect(samples.plain.width).toBe(2);
    expect(samples.plain.height).toBe(2);
    expect(samples.plain.transparentAlpha).toBe(0);
    expect(samples.background.width).toBe(4);
    expect(samples.background.height).toBe(4);
    expect(samples.background.byteLength).toBe(64);
    expect(samples.background.isClamped).toBe(true);
    expect(samples.background.red).toStrictEqual([ 255, 0, 0, 255 ]);
    expect(samples.background.white).toStrictEqual([ 255, 255, 255, 255 ]);
    expect(samples.background.blended).toStrictEqual([ 127, 255, 127, 255 ]);
  });

  test("encodes PNG, JPEG and WebP blobs and data URLs", async({ page }) => {
    const samples = await readBlobSamples(page);
    expect(samples.png.type).toBe("image/png");
    expect(samples.png.size).toBeGreaterThan(0);
    expect(samples.png.width).toBe(4);
    expect(samples.png.height).toBe(4);
    expect(samples.png.red).toStrictEqual([ 255, 0, 0, 255 ]);
    expect(samples.png.transparent).toStrictEqual([ 0, 0, 0, 0 ]);
    expect(samples.jpeg.type).toBe("image/jpeg");
    expect(samples.jpeg.size).toBeGreaterThan(0);
    expect(samples.jpeg.width).toBe(8);
    expect(samples.jpeg.height).toBe(8);
    expect(samples.jpeg.white[0]).toBeGreaterThan(240);
    expect(samples.jpeg.white[1]).toBeGreaterThan(240);
    expect(samples.jpeg.white[2]).toBeGreaterThan(240);
    expect(samples.jpeg.red[0]).toBeGreaterThan(240);
    expect(samples.jpeg.red[1]).toBeLessThan(30);
    expect(samples.jpeg.red[2]).toBeLessThan(30);
    expect(samples.webp.type).toBe("image/webp");
    expect(samples.webp.width).toBe(2);
    expect(samples.webp.height).toBe(2);
    expect(samples.dataUrl.prefix).toBe(true);
    expect(samples.dataUrl.loaded).toBe(true);
  });

  test("encodes PNG bytes in the browser with CompressionStream", async({ page }) => {
    const samples = await readPngBytesSamples(page);
    expect(samples.signature).toStrictEqual([
      0x89,
      0x50,
      0x4E,
      0x47,
      0x0D,
      0x0A,
      0x1A,
      0x0A,
    ]);
    expect(samples.length).toBeGreaterThan(0);
    expect(samples.width).toBe(4);
    expect(samples.height).toBe(4);
    expect(samples.red).toStrictEqual([ 255, 0, 0, 255 ]);
    expect(samples.transparent).toStrictEqual([ 0, 0, 0, 0 ]);
  });

  test("renders the generated preview HTML in the browser", async({ page }) => {
    const sprite = spriteFromColourRows([
      [ "#ff0000", null ],
      [ "#0000ff", "#00ff0080" ],
    ]);
    const html = await toPreviewHtml(sprite, {
      background: "#ffffff",
      scale:      2,
      title:      "Browser preview",
    });
    await page.setContent(html);
    await expect(page).toHaveTitle("Browser preview");
    await expect(page.getByText("4 × 4 pixels")).toBeVisible();
    const image = page.getByRole("img", { name: "Browser preview" });
    await expect(image).toBeVisible();
    await expect.poll(async() => {
      return await image.evaluate((element) => {
        return (element as HTMLImageElement).naturalWidth;
      });
    }).toBe(4);
    const dimensions = await image.evaluate((element) => {
      const picture = element as HTMLImageElement;
      return {
        height: picture.naturalHeight,
        width:  picture.naturalWidth,
      };
    });
    expect(dimensions.width).toBe(4);
    expect(dimensions.height).toBe(4);
  });
});
