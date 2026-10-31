/**
 * Hashes text into a short identifier that's the same every time for the same text, for naming generated classes.
 *
 * @param value - The text.
 * @returns The identifier, in letters and digits.
 */
export function hashText(value: string) {
  let hash = 5381;

  // A polynomial hash, kept to 32 bits so it stays exact in a JavaScript number.
  for (const character of value) {
    hash = (hash * 33 + (character.codePointAt(0) ?? 0)) % 4_294_967_296;
  }

  return hash.toString(36);
}
