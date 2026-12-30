/**
 * @file DOM helpers shared by the playground examples.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */
import {
  toCanvas,
  type BrowserRenderOptions,
  type Rgba,
  type Sprite,
} from "../src/index.js";

interface ElementOptions {
  className?: string;
  text?:      string;
}

interface SpriteFrameOptions {
  background?: string;
  scale?:      number;
}

interface SpriteFigure {
  caption: string;
  sprite:  Sprite;
}

interface SwatchItem {
  colour: Rgba;
  label:  string;
}

/**
 * Creates an element with optional class and text content.
 * @param tag - The HTML tag to create.
 * @param options - The class and text to apply.
 * @returns The new element.
 */
const createElement = <Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  options?: ElementOptions,
): HTMLElementTagNameMap[Tag] => {
  const element = document.createElement(tag);
  if (options?.className !== undefined) {
    element.className = options.className;
  }
  if (options?.text !== undefined) {
    element.textContent = options.text;
  }
  return element;
};

/**
 * Puts several elements inside a vertical output stack.
 * @param children - The elements to arrange.
 * @returns The stack element.
 */
const createStack = (...children: Array<HTMLElement>): HTMLElement => {
  const stack = createElement("div", { className: "output-stack" });
  stack.append(...children);
  return stack;
};

/**
 * Formats a sprite's dimensions for a caption or metadata list.
 * @param sprite - The sprite whose size should be described.
 * @returns A short size label.
 */
const describeDimensions = (
  sprite: Pick<Sprite, "height" | "width">,
): string => {
  return `${String(sprite.width)} × ${String(sprite.height)} px`;
};

/**
 * Picks a whole-number zoom so a sprite looks comfortable on the page.
 * @param sprite - The sprite to display.
 * @returns The zoom factor for the display canvas.
 */
const calculateDisplayScale = (sprite: Sprite): number => {
  const longestSide = Math.max(sprite.width, sprite.height);
  return Math.max(1, Math.floor(144 / longestSide));
};

/**
 * Renders a sprite to a canvas inside a checkered display frame.
 * @param sprite - The sprite to show.
 * @param options - Optional background colour and zoom.
 * @returns The frame holding the canvas.
 */
const renderSpriteFrame = (
  sprite: Sprite,
  options?: SpriteFrameOptions,
): HTMLElement => {
  const frame = createElement("div", { className: "sprite-frame checker" });
  const canvasOptions: BrowserRenderOptions = {
    scale: options?.scale ?? calculateDisplayScale(sprite),
  };
  if (options?.background !== undefined) {
    canvasOptions.background = options.background;
  }
  frame.append(toCanvas(sprite, canvasOptions));
  return frame;
};

/**
 * Renders a sprite with a caption beneath it.
 * @param sprite - The sprite to show.
 * @param caption - The text below the sprite.
 * @param options - Optional background colour and zoom.
 * @returns The figure element.
 */
const createSpriteFigure = (
  sprite: Sprite,
  caption: string,
  options?: SpriteFrameOptions,
): HTMLElement => {
  const figure = createElement("figure", { className: "sprite-card" });
  figure.append(
    renderSpriteFrame(sprite, options),
    createElement("figcaption", { text: caption }),
  );
  return figure;
};

/**
 * Shows two sprites side by side, such as before and after a transform.
 * @param before - The first sprite and its label.
 * @param after - The second sprite and its label.
 * @returns The paired figures.
 */
const createSpritePair = (
  before: SpriteFigure,
  after: SpriteFigure,
): HTMLElement => {
  const pair = createElement("div", { className: "sprite-pair" });
  pair.append(
    createSpriteFigure(before.sprite, before.caption),
    createSpriteFigure(after.sprite, after.caption),
  );
  return pair;
};

/**
 * Builds a definition list of labels and values.
 * @param entries - The label and value pairs to show.
 * @returns The metadata list.
 */
const createMeta = (
  entries: ReadonlyArray<readonly [ string, string ]>,
): HTMLElement => {
  const list = createElement("dl", { className: "meta" });
  for (const [ label, value ] of entries) {
    list.append(
      createElement("dt", { text: label }),
      createElement("dd", { text: value }),
    );
  }
  return list;
};

/**
 * Shows colour swatches with captions.
 * @param items - The colours and labels to show.
 * @returns The swatch grid.
 */
const createSwatches = (items: ReadonlyArray<SwatchItem>): HTMLElement => {
  const container = createElement("div", { className: "swatches" });
  for (const item of items) {
    const card = createElement("figure", { className: "swatch-card" });
    const swatch = createElement("div", { className: "swatch" });
    const alpha = item.colour.alpha / 255;
    swatch.style.backgroundColor = `rgba(${String(item.colour.red)}, `
      + `${String(item.colour.green)}, ${String(item.colour.blue)}, `
      + `${alpha.toFixed(2)})`;
    card.append(swatch, createElement("figcaption", { text: item.label }));
    container.append(card);
  }
  return container;
};

/**
 * Shows an image loaded from a URL or bytes.
 * @param source - The image source URL.
 * @param alt - Alternative text describing the image.
 * @returns The framed image.
 */
const createImageFrame = (source: string, alt: string): HTMLElement => {
  const frame = createElement("div", { className: "sprite-frame checker" });
  const image = createElement("img", { className: "sprite-image" });
  image.alt = alt;
  image.src = source;
  frame.append(image);
  return frame;
};

/**
 * Displays a generated preview HTML document inside a sandboxed iframe.
 * @param html - The preview document to embed.
 * @returns The framed preview.
 */
const createPreviewFrame = (html: string): HTMLElement => {
  const frame = createElement("iframe", { className: "preview-frame" });
  frame.title = "Generated preview HTML";
  frame.setAttribute("sandbox", "");
  frame.srcdoc = html;
  return frame;
};

/**
 * Shows a block of preformatted text, such as JSON or a file path.
 * @param text - The text to display.
 * @returns The text panel.
 */
const createTextOutput = (text: string): HTMLElement => {
  return createElement("pre", { className: "output-text", text: text });
};

/**
 * Creates a short explanatory note beneath an output.
 * @param text - The note to display.
 * @returns The note element.
 */
const createNote = (text: string): HTMLElement => {
  return createElement("p", { className: "output-note", text: text });
};

export {
  createElement,
  createImageFrame,
  createMeta,
  createNote,
  createPreviewFrame,
  createSpriteFigure,
  createSpritePair,
  createStack,
  createSwatches,
  createTextOutput,
  describeDimensions,
  renderSpriteFrame,
};
