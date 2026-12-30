/**
 * @file Examples that encode sprites into image files and browser blobs.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */
import {
  encodeImage,
  toBlob,
  toBmp,
  toDataUrl,
  toPng,
} from "../../src/index.js";
import { heart } from "../samples.js";
import {
  createImageFrame,
  createMeta,
  createStack,
} from "../ui.js";
import type { ExampleGroup } from "../types.js";

const encode = async(): Promise<HTMLElement> => {
  const encoded = await encodeImage(heart, { format: "png", scale: 8 });
  const url = URL.createObjectURL(
    new Blob([ encoded.data ], { type: encoded.mimeType }),
  );
  return createStack(
    createImageFrame(url, "encodeImage output"),
    createMeta([
      [ "MIME type", encoded.mimeType ],
      [ "Extension", encoded.extension ],
      [ "Size", `${String(encoded.width)} × ${String(encoded.height)} px` ],
      [ "Bytes", String(encoded.data.length) ],
    ]),
  );
};

const png = async(): Promise<HTMLElement> => {
  const bytes = await toPng(heart, { scale: 8 });
  const url = URL.createObjectURL(
    new Blob([ bytes ], { type: "image/png" }),
  );
  return createStack(
    createImageFrame(url, "toPng output"),
    createMeta([
      [ "Format", "PNG" ],
      [ "Bytes", String(bytes.length) ],
      [ "Signature", bytes.slice(0, 4).join(" ") ],
    ]),
  );
};

const bmp = (): HTMLElement => {
  const bytes = toBmp(heart, { scale: 8 });
  const url = URL.createObjectURL(
    new Blob([ bytes ], { type: "image/bmp" }),
  );
  return createStack(
    createImageFrame(url, "toBmp output"),
    createMeta([
      [ "Format", "32-bit BMP" ],
      [ "Bytes", String(bytes.length) ],
      [ "Header", String.fromCodePoint(...bytes.slice(0, 2)) ],
    ]),
  );
};

const blob = async(): Promise<HTMLElement> => {
  const result = await toBlob(heart, {
    format:  "webp",
    quality: 0.9,
    scale:   8,
  });
  const url = URL.createObjectURL(result);
  return createStack(
    createImageFrame(url, "toBlob output"),
    createMeta([
      [ "Blob type", result.type ],
      [ "Bytes", String(result.size) ],
    ]),
  );
};

const dataUrl = (): HTMLElement => {
  const result = toDataUrl(heart, { format: "png", scale: 8 });
  return createStack(
    createImageFrame(result, "toDataUrl output"),
    createMeta([
      [ "Prefix", result.slice(0, 22) ],
      [ "Characters", String(result.length) ],
    ]),
  );
};

const encodeExamples: ExampleGroup = {
  description: "Encode sprites as bytes, blobs, and data URLs for the browser "
    + "or the server.",
  examples: [
    {
      code: `import { encodeImage } from "@spellware/pixel-art-engine";

const encoded = await encodeImage(heart, {
  format: "png",
  scale: 8,
});
// encoded.data, mimeType, extension, width, height`,
      description: "Encodes a PNG or BMP and returns bytes with metadata.",
      id:          "encode-image",
      name:        "encodeImage",
      run:         encode,
    },
    {
      code: `import { toPng } from "@spellware/pixel-art-engine";

const bytes = await toPng(heart, { scale: 8 });
const blob = new Blob([bytes], { type: "image/png" });`,
      description: "Encodes a PNG in the browser or on the server.",
      id:          "to-png",
      name:        "toPng",
      run:         png,
    },
    {
      code: `import { toBmp } from "@spellware/pixel-art-engine";

const bytes = toBmp(heart, { scale: 8 });
// A synchronous 32-bit BMP with no dependencies`,
      description: "Encodes a 32-bit BMP synchronously.",
      id:          "to-bmp",
      name:        "toBmp",
      run:         bmp,
    },
    {
      code: `import { toBlob } from "@spellware/pixel-art-engine";

const blob = await toBlob(heart, {
  format: "webp",
  quality: 0.9,
  scale: 8,
});`,
      description: "Encodes a PNG, JPEG, or WebP Blob in the browser.",
      id:          "to-blob",
      name:        "toBlob",
      run:         blob,
    },
    {
      code: `import { toDataUrl } from "@spellware/pixel-art-engine";

const dataUrl = toDataUrl(heart, {
  format: "png",
  scale: 8,
});`,
      description: "Encodes a PNG, JPEG, or WebP data URL in the browser.",
      id:          "to-data-url",
      name:        "toDataUrl",
      run:         dataUrl,
    },
  ],
  id:   "encoding",
  name: "Encoding",
};

export { encodeExamples };
