/** @format */
import { PRICE } from '../config.js';
import { parseInscription } from './inscription.js';
import { basePrices, fountainsPrice, robinsonPrice, toByn } from './pricing.js';
import { ruPlural } from '../lib/text.js';

function countsText(letters, hearts) {
  return [
    letters ? ruPlural(letters, 'буква', 'буквы', 'букв') : '',
    hearts ? ruPlural(hearts, 'сердце', 'сердца', 'сердец') : '',
  ]
    .filter(Boolean)
    .join(' + ');
}

function breakdown({ letters, hearts, units }, fountains, venue, totalNo, totalYes) {
  const label =
    [letters ? `Letters ${letters}` : '', hearts ? `Hearts ${hearts}` : ''].filter(Boolean).join(' + ') +
    ' (discount applied)';
  const rows = [{ label, usd: totalNo - venue - fountains }];
  if (fountains) rows.push({ label: 'Double fountains', usd: fountains });
  if (venue) rows.push({ label: 'Robinson club', usd: venue });
  rows.push({ label: 'Without pyrotechnics', usd: totalNo, kind: 'total' });
  rows.push({ label: `Pyrotechnics ${units} × ${PRICE.PYRO_PER_UNIT}`, usd: units * PRICE.PYRO_PER_UNIT });
  rows.push({ label: 'With pyrotechnics', usd: totalYes, kind: 'total accent' });
  return rows;
}

export function calculateQuote({ text, robinson, fountains, rate }) {
  const { chars, letters, hearts, units } = parseInscription(text);
  if (!units) return null;
  const base = basePrices(letters, hearts, fountains);
  const venue = robinsonPrice(robinson);
  const usdNo = base.usdNo + venue;
  const usdYes = base.usdYes + venue;
  const counts = { letters, hearts, units };
  return {
    chars,
    counts,
    countsText: countsText(letters, hearts),
    prices: {
      usdNo,
      usdYes,
      bynNo: toByn(base.usdNo, venue, rate),
      bynYes: toByn(base.usdYes, venue, rate),
    },
    breakdown: breakdown(counts, fountainsPrice(fountains), venue, usdNo, usdYes),
  };
}
