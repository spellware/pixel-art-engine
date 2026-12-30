/**
 * @file Colour parsing, formatting and mixing.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */
import { maximumChannelValue, opaqueAlpha } from "./constants.js";
import { clamp } from "./helpers.js";
import type { ColourInput, ColourObject, Rgba } from "./types/index.js";

const hexadecimalRadix = 16;
const shortHexLength = 3;
const shortHexWithAlphaLength = 4;
const fullHexWithAlphaLength = 8;
const hexPairLength = 2;
const colourPattern
  = /^#(?:[\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/iu;
const transparentColour: Rgba = {
  alpha: 0,
  blue:  0,
  green: 0,
  red:   0,
};

/**
 * Converts one channel to a rounded value between 0 and 255.
 * @param value - The channel value to normalise.
 * @param name - The channel name, for the error message.
 * @returns The rounded, clamped channel value.
 * @throws {RangeError} When the channel is not a finite number.
 */
const normaliseChannel = (value: number, name: string): number => {
  if (!Number.isFinite(value)) {
    throw new RangeError(`The ${name} channel must be a finite number.`);
  }
  return Math.round(clamp(value, 0, maximumChannelValue));
};

/**
 * Reads one two digit hexadecimal pair from a colour string.
 * @param digits - The full colour digits without the hash.
 * @param start - Where the pair begins in the string.
 * @returns The channel value from 0 to 255.
 */
const readHexPair = (digits: string, start: number): number => {
  return Number.parseInt(
    digits.slice(start, start + hexPairLength),
    hexadecimalRadix,
  );
};

/**
 * Turns six or eight hexadecimal digits into a colour.
 * @param digits - The digits with alpha already expanded to two characters.
 * @returns The parsed colour.
 */
const parseHexDigits = (digits: string): Rgba => {
  const alpha = digits.length === fullHexWithAlphaLength
    ? readHexPair(digits, 6)
    : opaqueAlpha;
  return {
    alpha: alpha,
    blue:  readHexPair(digits, 4),
    green: readHexPair(digits, 2),
    red:   readHexPair(digits, 0),
  };
};

/**
 * Turns a colour object into a normalised RGBA colour.
 * @param colour - The colour object to normalise.
 * @returns The parsed colour with every channel filled in.
 */
const parseColourObject = (colour: ColourObject): Rgba => {
  return {
    alpha: normaliseChannel(colour.alpha ?? maximumChannelValue, "alpha"),
    blue:  normaliseChannel(colour.blue, "blue"),
    green: normaliseChannel(colour.green, "green"),
    red:   normaliseChannel(colour.red, "red"),
  };
};

/**
 * Parses a colour from a hexadecimal string or RGB(A) object.
 * Supports #rgb, #rgba, #rrggbb, and #rrggbbaa, case-insensitively.
 * Null and undefined become a transparent pixel.
 * @param value - The colour to parse.
 * @returns The colour with red, green, blue, and alpha channels.
 * @throws {Error} When a string is not a supported hexadecimal colour.
 * @throws {RangeError} When an object channel is not a finite number.
 */
const parseColour = (value: ColourInput): Rgba => {
  if (value === null || value === undefined) {
    return { ...transparentColour };
  }
  if (typeof value !== "string") {
    return parseColourObject(value);
  }
  const trimmed = value.trim();
  if (!colourPattern.test(trimmed)) {
    throw new Error(
      `Invalid colour "${value}". Expected #rgb, #rgba, #rrggbb, or #rrggbbaa.`,
    );
  }
  const digits = trimmed.slice(1);
  const isShort = digits.length === shortHexLength
    || digits.length === shortHexWithAlphaLength;
  const expanded = isShort
    ? Array.from(digits, (digit) => {
      return `${digit}${digit}`;
    }).join("")
    : digits;
  return parseHexDigits(expanded);
};

/**
 * Formats one channel as two hexadecimal digits.
 * @param channel - The channel value from 0 to 255.
 * @returns The two digit hexadecimal text.
 */
const formatChannel = (channel: number): string => {
  return channel.toString(hexadecimalRadix).padStart(hexPairLength, "0");
};

/**
 * Formats a colour as lowercase CSS hexadecimal notation.
 * @param colour - The colour to format.
 * @param options - Options for formatting the colour.
 * @param options.includeAlpha - Whether to append the alpha channel as two
 * extra digits.
 * @returns A string such as #ff8fa6 or #ff8fa6cc.
 */
const toHex = (
  colour: ColourInput,
  options?: { includeAlpha?: boolean },
): string => {
  const parsed = parseColour(colour);
  const channels = [ parsed.red, parsed.green, parsed.blue ];
  if (options?.includeAlpha === true) {
    channels.push(parsed.alpha);
  }
  const digits = channels.map((channel) => {
    return formatChannel(channel);
  }).join("");
  return `#${digits}`;
};

/**
 * Blends two colours, including their alpha channels.
 * @param from - The colour at amount 0.
 * @param to - The colour at amount 1.
 * @param amount - How far to move from the first colour to the second colour.
 * @returns The blended colour.
 * @throws {RangeError} When the amount is not a finite number.
 */
const mixColours = (
  from: ColourInput,
  to: ColourInput,
  amount: number,
): Rgba => {
  if (!Number.isFinite(amount)) {
    throw new RangeError("The mix amount must be a finite number.");
  }
  const start = parseColour(from);
  const end = parseColour(to);
  const progress = clamp(amount, 0, 1);
  const blend = (first: number, second: number): number => {
    return Math.round(first + (second - first) * progress);
  };
  return {
    alpha: blend(start.alpha, end.alpha),
    blue:  blend(start.blue, end.blue),
    green: blend(start.green, end.green),
    red:   blend(start.red, end.red),
  };
};

export { mixColours, parseColour, toHex };
