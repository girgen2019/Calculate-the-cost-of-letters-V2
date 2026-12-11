/** @format */
import { parseInscription } from './inscription.js';
import { basePrices, robinsonPrice, toByn } from './pricing.js';

export function calculateQuote({ text, robinson, fountains, rate }) {
  const { chars, letters, hearts, units } = parseInscription(text);
  if (!units) return null;
  const base = basePrices(letters, hearts, fountains);
  const venue = robinsonPrice(robinson);
  return {
    chars,
    counts: { letters, hearts, units },
    prices: {
      usdNo: base.usdNo + venue,
      usdYes: base.usdYes + venue,
      bynNo: toByn(base.usdNo, venue, rate),
      bynYes: toByn(base.usdYes, venue, rate),
    },
  };
}
