# Pixel Art Engine

Compile pixel art from code into sprites, canvases, and image files. The engine works in the browser and on the server, with no runtime dependencies.

You describe a picture as rows of characters and a palette, a grid of colours, a flat list of palette indexes, or raw RGBA pixels. The engine turns it into a sprite you can layer, flip, scale, and outline, then export as a PNG, BMP, canvas, Blob, data URL, or `ImageData`.

Every function is typed and documented with JSDoc, so your editor can show autocomplete and hints as you build.

## Installation

```bash
npm i @spellware/pixel-art-engine
```

The package is an ES module and ships its own TypeScript declarations.

## Quick start

### From character rows

Each character stands for a colour from the palette, and a full stop is transparent. Rows may only contain A-Z, a-z, 0-9, and full stops. Any other character throws a clear error. Palette values can be hexadecimal strings or RGB(A) objects.

```ts
import { spriteFromRows, toPng } from "@spellware/pixel-art-engine";

const heart = spriteFromRows(
  [
    ".aa.aa.",
    "abaaaaa",
    "aaaaaaa",
    ".aaaaa.",
    "..aaa..",
    "...a...",
  ],
  {
    a: "#F2B6D3",
    b: "#FFFFFF",
  },
);

const png = await toPng(heart, { scale: 8 });
```

### From a grid of colours

Null and undefined entries become transparent pixels. Colours can be `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`, or `{ red, green, blue, alpha? }` objects.

```ts
import { spriteFromColourRows } from "@spellware/pixel-art-engine";

const flag = spriteFromColourRows([
  [ "#ff0000", null ],
  [ "#0000ff", { blue: 0, green: 255, red: 0 } ],
]);
```

### From a flat palette index array

This is the same indexed layout used by paint-by-number grids. The height is inferred when you omit it.

```ts
import { spriteFromPalette } from "@spellware/pixel-art-engine";

const sprite = spriteFromPalette({
  width: 3,
  cells: [ 0, 1, null, 2, 1, 0 ],
  palette: [ "#2b1a3a", "#ff8fa6", "#fbf3e4" ],
});
```

### From raw RGBA pixels

```ts
import { createSprite, spriteFromRgba } from "@spellware/pixel-art-engine";

const blank = createSprite(16, 16);
const fromPixels = spriteFromRgba({
  width: 2,
  height: 1,
  pixels: new Uint8ClampedArray([
    255, 0, 0, 255,
    0, 0, 255, 255,
  ]),
});
```

## Composing sprites

All transforms return a new sprite, so the original is never changed.

```ts
import {
  flipSprite,
  outlineSprite,
  pasteSprite,
  scaleSprite,
} from "@spellware/pixel-art-engine";

const body = spriteFromRows([ "aa", "aa" ], { a: "#7ddcb2" });
const eyes = spriteFromRows([ "b.b" ], { b: "#2b1a3a" });

const flipped = flipSprite(body, "horizontal");
const outlined = outlineSprite(body, "#2b1a3a");
const scaled = scaleSprite(body, 4);
const layered = pasteSprite(body, eyes, { x: 0, y: 0 });
```

`outlineSprite` checks the four sides by default. Pass `{ diagonals: true }` to include corners.

## Exporting images

### On the server or anywhere

These functions do not need a browser or any Node.js built-ins. PNG encoding uses the standard `CompressionStream` API, which is available in Node.js 18 or later and in all modern browsers. BMP encoding is synchronous and has no environment requirements.

```ts
import { encodeImage, toBmp, toPng } from "@spellware/pixel-art-engine";

const pngBytes = await toPng(sprite, { scale: 4 });
const bmpBytes = toBmp(sprite, { scale: 4 });

const encoded = await encodeImage(sprite, {
  format: "png",
  scale: 8,
});

encoded.data;      // Uint8Array
encoded.mimeType;  // "image/png"
encoded.extension; // "png"
encoded.width;
encoded.height;
```

Write the bytes wherever your server stores files:

```ts
import { writeFile } from "node:fs/promises";

await writeFile("heart.png", await toPng(heart, { scale: 8 }));
```

### In the browser

```ts
import {
  toBlob,
  toCanvas,
  toDataUrl,
  toImageData,
} from "@spellware/pixel-art-engine";

const canvas = toCanvas(sprite, {
  scale: 4,
  background: "#fbf3e4",
});

const imageData = toImageData(sprite, { scale: 4 });

const blob = await toBlob(sprite, {
  format: "webp",
  quality: 0.9,
  scale: 8,
});

const dataUrl = toDataUrl(sprite, { format: "png", scale: 4 });
```

`toBlob` and `toDataUrl` support `"png"`, `"jpeg"`, and `"webp"`. JPEG cannot store transparency, so it uses a white backdrop unless you pass a `background`. Passing `scale` enlarges the image by a whole number using nearest-neighbour scaling, so every pixel stays sharp.

## Previewing in a browser

The `/preview` subpath is for Node.js scripts. It writes a self-contained HTML page with the rendered PNG embedded and opens it in your default browser.

```ts
import { previewSprite } from "@spellware/pixel-art-engine/preview";

const preview = await previewSprite(heart, { scale: 8 });

console.log(preview.filePath);

// Remove the temporary folder when you are done with it:
await preview.cleanup();
```

`open` defaults to `true`. Set `open: false` in CI, SSH sessions, or headless environments, and open `filePath` yourself. If the browser command cannot start, `previewSprite` throws an error that includes the file path, so you can still open it manually.

If you only want the HTML document, use `toPreviewHtml`:

```ts
import { toPreviewHtml } from "@spellware/pixel-art-engine/preview";

const html = await toPreviewHtml(heart, {
  background: "#fbf3e4",
  scale:      8,
  title:      "My heart",
});
```

Preview options are `background`, `scale`, and `title`. `previewSprite` also accepts `open` and returns an object with `cleanup`, `filePath`, `height`, `opened`, and `width`.

## Colours

```ts
import { mixColours, parseColour, toHex } from "@spellware/pixel-art-engine";

parseColour("#f80");      // { red: 255, green: 136, blue: 0, alpha: 255 }
parseColour(null);        // { red: 0, green: 0, blue: 0, alpha: 0 }

toHex("#FF8000");         // "#ff8000"
toHex("#ff800080", { includeAlpha: true }); // "#ff800080"

mixColours("#000000", "#ffffff", 0.5); // { red: 128, green: 128, blue: 128, alpha: 255 }
```

## API reference

### Creating sprites

| Function | What it does |
| --- | --- |
| `createSprite(width, height)` | Makes a blank, transparent sprite. |
| `spriteFromRows(rows, palette)` | Builds a sprite from character rows and a palette. Only A-Z, a-z, 0-9, and full stops are allowed. A full stop is transparent. |
| `spriteFromColourRows(rows)` | Builds a sprite from a two-dimensional array of colours. |
| `spriteFromPalette({ width, height?, cells, palette })` | Builds a sprite from a flat list of palette indexes. Null or undefined cells are transparent. |
| `spriteFromRgba({ width, height, pixels })` | Copies raw RGBA pixel data into a sprite. |

### Transforming sprites

| Function | What it does |
| --- | --- |
| `pasteSprite(base, top, offset?)` | Lays one sprite on top of another, skipping transparent pixels. |
| `flipSprite(sprite, direction?)` | Flips horizontally (default) or vertically. |
| `scaleSprite(sprite, scale?)` | Enlarges by a whole number without blurring. |
| `outlineSprite(sprite, colour, options?)` | Adds a one-pixel outline around filled pixels. |

### Rendering and encoding

| Function | Environment | What it does |
| --- | --- | --- |
| `renderSprite(sprite, options?)` | Anywhere | Returns flat RGBA pixels and dimensions. |
| `compositeOverBackground(image, background)` | Anywhere | Layers an image over a background colour. |
| `toPng(sprite, options?)` | Anywhere | Encodes a PNG as a `Uint8Array`. |
| `toBmp(sprite, options?)` | Anywhere | Encodes a 32-bit BMP as a `Uint8Array`. |
| `encodeImage(sprite, options?)` | Anywhere | Encodes a PNG or BMP and returns the bytes with the MIME type, extension, and dimensions. |
| `toCanvas(sprite, options?)` | Browser | Draws the sprite onto a new canvas. |
| `toImageData(sprite, options?)` | Browser | Returns browser `ImageData`. |
| `toBlob(sprite, options?)` | Browser | Encodes a PNG, JPEG, or WebP `Blob`. |
| `toDataUrl(sprite, options?)` | Browser | Encodes a PNG, JPEG, or WebP data URL. |
| `toPreviewHtml(sprite, options?)` | `/preview` | Returns a self-contained HTML preview document. |
| `previewSprite(sprite, options?)` | `/preview` | Writes a temporary preview HTML file and optionally opens it. |

The browser helpers throw a clear error when called outside a browser or when the browser cannot provide 2D canvas graphics or `ImageData`.

### Shared types

`Sprite`, `RenderedImage`, `Rgb`, `Rgba`, `ColourObject`, `ColourInput`, `Palette`, `Point`, `FlipDirection`, `OutlineOptions`, `RenderOptions`, `PaletteGridOptions`, `RgbaGridOptions`, `ImageFormat`, `EncodeOptions`, `EncodedImage`, `CanvasFormat`, `BrowserRenderOptions`, `BlobOptions`, and `DataUrlOptions`.

## Development

You need Node.js and [pnpm](https://pnpm.io/).

| Command | What it does |
| --- | --- |
| `pnpm preview` | Starts the Vite preview server at <http://localhost:8001/>. |
| `pnpm run docs` | Builds the static docs site into `site/`. |
| `pnpm test` | Runs every unit test with 100 per cent coverage thresholds. |
| `pnpm test:e2e` | Runs the Playwright browser rendering tests in Chromium. |
| `pnpm lint` | Lints `src`, `test`, `e2e`, `playground`, and `docs` with no warnings allowed. |
| `pnpm typecheck` | Type-checks the package, playground, and docs without emitting files. |
| `pnpm build` | Compiles the package into `prod/`. |

The playground in `playground/` shows a live example of every exported method, with code on one side and the real output on the other. Node-only `/preview` helpers are also run through the Vite development server. The docs build in `docs/` produces the same page as a static site in `site/`, ready to serve from `pixel-engine.spellware.dev`, with the shared SpellWare headers script loaded for metadata, consent, and analytics without its shared UI.

pnpm 12 reserves `pnpm docs` for its own package-docs command, so the script is run with `pnpm run docs`.

Unit tests live in `test/` and use [Vitest](https://vitest.dev/). Browser tests live in `e2e/` and use [Playwright](https://playwright.dev/). Install Chromium once before running them, or point `CHROMIUM_PATH` at an existing browser:

```bash
pnpm exec playwright install chromium
pnpm test:e2e
```

## Feedback and bugs

If you find a bug or have an idea, please [open an issue](https://github.com/spellware/pixel-art-engine/issues).

## Licence

This software is licensed under the [SpellWare Licence](https://docs.spellware.dev/legal/license/). It is proprietary and source-visible, and it is not open source. Copyright held by SpellWare.
