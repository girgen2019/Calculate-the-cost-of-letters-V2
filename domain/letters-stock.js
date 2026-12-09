/** @format */
import { STOCK_LETTERS } from '../config.js';
import { parseInscription } from './inscription.js';

export function findLetters(word, stock = STOCK_LETTERS) {
  const left = [...stock];
  const found = [];
  const missing = [];
  parseInscription(word).chars.forEach((ch) => {
    const i = left.indexOf(ch);
    if (i >= 0) {
      found.push(ch);
      left.splice(i, 1);
    } else {
      missing.push(ch);
    }
  });
  return { found, missing };
}
