/**
 * @file Shared type definitions for the pixel art engine.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */

/**
 * A colour with red, green, and blue channels from 0 to 255.
 */
interface Rgb {
  blue:  number;
  green: number;
  red:   number;
}

/**
 * A colour with red, green, blue, and alpha channels from 0 to 255.
 */
interface Rgba extends Rgb {
  alpha: number;
}

/**
 * A colour object accepted anywhere the engine takes a colour.
 */
interface ColourObject {
  alpha?: number;
  blue:   number;
  green:  number;
  red:    number;
}

/**
 * Any colour the engine understands: a hexadecimal string, an RGB or RGBA
 * object, or null or undefined for a transparent pixel.
 */
type ColourInput = ColourObject | string | null | undefined;

/**
 * A map of single characters to colours, used alongside rows of text.
 */
type Palette = Readonly<Record<string, ColourInput>>;

/**
 * A position on a sprite grid.
 */
interface Point {
  x: number;
  y: number;
}

/**
 * A rectangular grid of RGBA pixels stored in row-major order.
 * Every sprite uses four bytes per pixel: red, green, and blue channels,
 * followed by alpha.
 */
interface Sprite {
  height: number;
  pixels: Uint8ClampedArray<ArrayBuffer>;
  width:  number;
}

/**
 * Flat RGBA image data with its dimensions, ready to encode or draw.
 */
interface RenderedImage {
  height: number;
  pixels: Uint8ClampedArray<ArrayBuffer>;
  width:  number;
}

/**
 * Which way a sprite should be flipped.
 */
type FlipDirection = "horizontal" | "vertical";

/**
 * Options for drawing an outline around filled pixels.
 */
interface OutlineOptions {

  /**
   * Include diagonally touching neighbours as well as the four sides.
   */
  diagonals?: boolean;
}

/**
 * Options for rendering a sprite to a flat image.
 */
interface RenderOptions {

  /**
   * The number of image pixels each sprite pixel covers. Defaults to 1.
   */
  scale?: number;
}

/**
 * Input for building a sprite from palette indexes.
 */
interface PaletteGridOptions {

  /**
   * A flat row-major list of palette indexes. A null or undefined entry
   * becomes transparent.
   */
  cells: ReadonlyArray<number | null | undefined>;

  /**
   * The height of the grid in cells. Inferred from the cell count when
   * omitted.
   */
  height?: number;

  /**
   * The colours that each cell index refers to.
   */
  palette: ReadonlyArray<ColourInput>;

  /**
   * The width of the grid in cells.
   */
  width: number;
}

/**
 * Input for building a sprite from raw RGBA pixel data.
 */
interface RgbaGridOptions {
  height: number;
  pixels: ArrayLike<number>;
  width:  number;
}

/**
 * Image formats that can be encoded without a browser.
 */
type ImageFormat = "bmp" | "png";

/**
 * Options for encoding a sprite into an image file.
 */
interface EncodeOptions extends RenderOptions {

  /**
   * The output format. Defaults to "png".
   */
  format?: ImageFormat;
}

/**
 * An encoded image file with its metadata.
 */
interface EncodedImage {
  data:      Uint8Array<ArrayBuffer>;
  extension: ImageFormat;
  height:    number;
  mimeType:  "image/bmp" | "image/png";
  width:     number;
}

/**
 * Image formats that a browser canvas can encode.
 */
type CanvasFormat = "jpeg" | "png" | "webp";

/**
 * Options for rendering a sprite to a browser surface.
 */
interface BrowserRenderOptions extends RenderOptions {

  /**
   * A colour to place behind transparent pixels.
   */
  background?: ColourInput;
}

/**
 * Options for encoding a sprite through a browser canvas.
 */
interface BlobOptions extends BrowserRenderOptions {

  /**
   * The output format. Defaults to "png".
   */
  format?: CanvasFormat;

  /**
   * The compression quality from 0 to 1 for lossy formats.
   */
  quality?: number;
}

/**
 * Options for creating a data URL through a browser canvas.
 */
type DataUrlOptions = BlobOptions;

/**
 * Options for building a self-contained HTML preview document.
 */
interface PreviewHtmlOptions extends BrowserRenderOptions {

  /**
   * The title shown in the browser tab and caption.
   */
  title?: string;
}

/**
 * Options for writing and optionally opening a preview document.
 */
interface PreviewSpriteOptions extends PreviewHtmlOptions {

  /**
   * Open the preview in the default browser. Defaults to true.
   */
  open?: boolean;
}

/**
 * A temporary preview document on disk.
 */
interface PreviewResult {

  /**
   * Removes the temporary preview directory.
   */
  cleanup: () => Promise<void>;

  /**
   * The path of the generated HTML file.
   */
  filePath: string;

  /**
   * The height of the rendered image in pixels.
   */
  height: number;

  /**
   * Whether a browser was opened.
   */
  opened: boolean;

  /**
   * The width of the rendered image in pixels.
   */
  width: number;
}

export type {
  BlobOptions,
  BrowserRenderOptions,
  CanvasFormat,
  ColourInput,
  ColourObject,
  DataUrlOptions,
  EncodeOptions,
  EncodedImage,
  FlipDirection,
  ImageFormat,
  OutlineOptions,
  Palette,
  PaletteGridOptions,
  Point,
  PreviewHtmlOptions,
  PreviewResult,
  PreviewSpriteOptions,
  RenderOptions,
  RenderedImage,
  Rgb,
  Rgba,
  RgbaGridOptions,
  Sprite,
};
