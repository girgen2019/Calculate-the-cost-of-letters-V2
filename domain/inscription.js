/** @format */
import { HEART_CHAR_CODE } from '../config.js';

export const HEART = String.fromCharCode(HEART_CHAR_CODE);

export const isHeart = (ch) => ch === HEART;

// The invisible "show as emoji" / "show as text" marks: a phone keyboard types ❤️ as ❤ + U+FE0F
const VARIATION_MARKS = /[︎️]/g;
// The invisible joiner inside combined emoji such as ❤️‍🔥
const JOINER = String.fromCharCode(0x200d);

// Splits the text into the characters a person sees: 😍 or 👍🏽 is one character, not two or four pieces.
// Old browsers without Intl.Segmenter split by code points: no half emoji, but 👍🏽 or ❤️‍🔥 count as 2 units there.
const segmenter = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter() : null;
function visibleChars(text) {
  if (segmenter) return Array.from(segmenter.segment(text), (s) => s.segment);
  return Array.from(text).filter((ch) => ch !== JOINER);
}

// Every visible character except spaces is one unit; ❤ and ❤️ are hearts, everything else is priced as a letter
export function parseInscription(text) {
  const chars = visibleChars(String(text).toLowerCase())
    .map((ch) => ch.replace(VARIATION_MARKS, ''))
    .filter((ch) => ch.trim());
  const hearts = chars.filter(isHeart).length;
  return { chars, letters: chars.length - hearts, hearts, units: chars.length };
}
