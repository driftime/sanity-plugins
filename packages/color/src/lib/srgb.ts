import { isDefined } from "@repo/lib/utils";

/** Red, green, and blue channels in linear light. */
export type ColorChannels = [number, number, number];

/** Matches a three- or six-digit hex color, with or without a leading hash. */
const hexPattern = /^#?(?<digits>[\da-f]{3}|[\da-f]{6})$/iu;

/** Matches an RGB color in the modern space-separated form or the legacy comma-separated form. */
const rgbPattern = /^rgb\(\s*(?<red>\d{1,3})\s*[\s,]\s*(?<green>\d{1,3})\s*[\s,]\s*(?<blue>\d{1,3})\s*\)$/u;

/**
 * Converts an sRGB-encoded channel to linear light. Color arithmetic only works on linear values.
 *
 * @param channel - The encoded channel, from 0 to 1.
 * @returns The linear channel.
 */
function toLinearChannel(channel: number) {
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

/**
 * Converts a linear channel back to sRGB encoding.
 *
 * @param channel - The linear channel.
 * @returns The encoded channel, from 0 to 1.
 */
function toGammaChannel(channel: number) {
  return channel <= 0.0031308 ? channel * 12.92 : 1.055 * Math.max(channel, 0) ** (1 / 2.4) - 0.055;
}

/**
 * Converts linear channels to display values, clamping anything out of range.
 *
 * @param channels - The red, green, and blue channels.
 * @returns Each channel from 0 to 255.
 */
function toDisplayChannels(channels: ColorChannels) {
  return channels.map((channel) => Math.round(Math.min(Math.max(toGammaChannel(channel), 0), 1) * 255));
}

/**
 * Reads a hex color as linear RGB channels, expanding the three-digit form.
 *
 * @param value - A three- or six-digit hex color, with or without a leading hash.
 * @returns The red, green, and blue channels, or undefined when the color is malformed.
 */
export function parseHex(value: string): ColorChannels | undefined {
  const { digits } = hexPattern.exec(value.trim())?.groups ?? {};
  if (!isDefined(digits)) return undefined;

  const expanded = digits.length === 3 ? digits.replaceAll(/(?<digit>[\da-f])/giu, "$<digit>$<digit>") : digits;

  /**
   * Reads one two-digit channel.
   *
   * @param offset - Where the channel starts.
   * @returns The linear channel.
   */
  function readChannel(offset: number) {
    return toLinearChannel(Number.parseInt(expanded.slice(offset, offset + 2), 16) / 255);
  }

  return [readChannel(0), readChannel(2), readChannel(4)];
}

/**
 * Reads an RGB color as linear channels.
 *
 * @param value - An RGB color, space- or comma-separated.
 * @returns The red, green, and blue channels, or undefined when the color is malformed.
 */
export function parseRgb(value: string): ColorChannels | undefined {
  const { red, green, blue } = rgbPattern.exec(value.trim())?.groups ?? {};
  if (!isDefined(red) || !isDefined(green) || !isDefined(blue)) return undefined;

  const display: ColorChannels = [Number(red), Number(green), Number(blue)];
  if (display.some((channel) => channel > 255)) return undefined;

  const [displayRed, displayGreen, displayBlue] = display;

  return [toLinearChannel(displayRed / 255), toLinearChannel(displayGreen / 255), toLinearChannel(displayBlue / 255)];
}

/**
 * Formats linear channels as a hex color.
 *
 * @param channels - The red, green, and blue channels.
 * @returns The six-digit hex color.
 */
export function formatHex(channels: ColorChannels) {
  return `#${toDisplayChannels(channels)
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")}`;
}

/**
 * Formats linear channels as a space-separated RGB color.
 *
 * @param channels - The red, green, and blue channels.
 * @returns The RGB color.
 */
export function formatRgb(channels: ColorChannels) {
  return `rgb(${toDisplayChannels(channels).join(" ")})`;
}

/**
 * Calculates a color's relative luminance, which contrast is measured from.
 *
 * @param channels - The red, green, and blue channels.
 * @returns The relative luminance.
 */
export function getLuminance([red, green, blue]: ColorChannels) {
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}
