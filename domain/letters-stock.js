/** @format */
import { STOCK_LETTERS } from '../config.js?v=20261119b';
import { parseInscription } from './inscription.js?v=20261120c';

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
