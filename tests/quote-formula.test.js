/** @format */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateQuote } from '../domain/quote.js';

function readmeFormula(letters, hearts, robinson, fountains, rate) {
  const discounted = (letters * 15 + hearts * 25 - 30) / 2 + 30;
  const extra = fountains ? 16 : 0;
  const venue = robinson ? 5 : 0;
  const base = Math.ceil(discounted + extra);
  const pyro = Math.ceil(discounted + (letters + hearts) * 8 + extra);
  const byn = (usd) => (rate ? Math.ceil(usd * rate) + Math.round(venue * rate) : null);
  return { usdNo: base + venue, usdYes: pyro + venue, bynNo: byn(base), bynYes: byn(pyro) };
}

function random(seed) {
  return () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
}

const LETTERS = 'абвгдеёжзийклмнопрстуфхцчшщъыьэюяABCXYZ0123456789!?';
const RATES = [undefined, 0, 2, 2.9876, 3.0228, 3.0482, 3.4];

function inscription(next) {
  const letters = Math.floor(next() * 40);
  const hearts = Math.floor(next() * 6) + (letters ? 0 : 1);
  const chars = [];
  for (let i = 0; i < letters; i++) {
    const ch = LETTERS[Math.floor(next() * LETTERS.length)];
    chars.push(next() < 0.3 ? ch.toUpperCase() : ch);
  }
  for (let i = 0; i < hearts; i++) chars.splice(Math.floor(next() * (chars.length + 1)), 0, '❤');
  const text = chars.map((ch) => (next() < 0.15 ? ch + ' ' : ch)).join('');
  return { text: next() < 0.5 ? ' ' + text + '  ' : text, letters, hearts };
}

test('calculateQuote matches the README formula on 500 random inscriptions, options and rates', () => {
  const next = random(20261211);
  for (let run = 0; run < 500; run++) {
    const { text, letters, hearts } = inscription(next);
    const robinson = next() < 0.5;
    const fountains = next() < 0.5;
    const rate = RATES[Math.floor(next() * RATES.length)];
    const where = `#${run} "${text}" robinson=${robinson} fountains=${fountains} rate=${rate}`;
    const quote = calculateQuote({ text, robinson, fountains, rate });

    assert.deepEqual(quote.counts, { letters, hearts, units: letters + hearts }, where);
    assert.deepEqual(quote.prices, readmeFormula(letters, hearts, robinson, fountains, rate), where);

    const items = quote.breakdown.filter((row) => !row.kind);
    const pyro = items.pop();
    const withoutPyro = items.reduce((sum, row) => sum + row.usd, 0);
    assert.equal(withoutPyro, quote.prices.usdNo, where);
    assert.equal(withoutPyro + pyro.usd, quote.prices.usdYes, where);
  }
});

test('prices never go down when a letter, a heart or an option is added', () => {
  for (let letters = 0; letters <= 30; letters++) {
    for (let hearts = 0; hearts <= 5; hearts++) {
      if (!letters && !hearts) continue;
      const price = (l, h, robinson, fountains) =>
        calculateQuote({ text: 'а'.repeat(l) + '❤'.repeat(h), robinson, fountains, rate: 3 }).prices;
      const now = price(letters, hearts, false, false);
      for (const more of [price(letters + 1, hearts, false, false), price(letters, hearts + 1, false, false),
        price(letters, hearts, true, false), price(letters, hearts, false, true)]) {
        assert.ok(more.usdNo >= now.usdNo && more.usdYes >= now.usdYes, `${letters} letters, ${hearts} hearts`);
      }
      assert.ok(now.usdYes > now.usdNo, 'pyrotechnics always costs more');
    }
  }
});
