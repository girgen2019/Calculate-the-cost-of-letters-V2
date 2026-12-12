/** @format */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateQuote } from '../domain/quote.js';

const prices = (text, robinson, fountains, rate) => calculateQuote({ text, robinson, fountains, rate }).prices;

test('"Мама❤" with every option combination, rate 3.0482', () => {
  const rate = 3.0482;
  assert.deepEqual(prices('Мама❤', true, false, rate), { usdNo: 63, usdYes: 103, bynNo: 192, bynYes: 314 });
  assert.deepEqual(prices('Мама❤', false, false, rate), { usdNo: 58, usdYes: 98, bynNo: 177, bynYes: 299 });
  assert.deepEqual(prices('Мама❤', false, true, rate), { usdNo: 74, usdYes: 114, bynNo: 226, bynYes: 348 });
  assert.deepEqual(prices('Мама❤', true, true, rate), { usdNo: 79, usdYes: 119, bynNo: 241, bynYes: 363 });
});

test('one letter: the discount and rounding up', () => {
  assert.deepEqual(prices('А', false, false, 2), { usdNo: 23, usdYes: 31, bynNo: 46, bynYes: 62 });
});

test('no rate yet: USD is counted, BYN is null', () => {
  assert.deepEqual(prices('Мама❤', true, false, undefined), { usdNo: 63, usdYes: 103, bynNo: null, bynYes: null });
});

test('letters, hearts and characters come from the inscription; spaces and case do not matter', () => {
  const quote = calculateQuote({ text: ' Ма Ма❤ ', robinson: true, fountains: false, rate: 3.0482 });
  assert.deepEqual(quote.chars, ['м', 'а', 'м', 'а', '❤']);
  assert.deepEqual(quote.counts, { letters: 4, hearts: 1, units: 5 });
  assert.deepEqual(quote.prices, prices('мама❤', true, false, 3.0482));
});

test('empty text or only spaces: no quote', () => {
  assert.equal(calculateQuote({ text: '', robinson: true, fountains: true, rate: 3 }), null);
  assert.equal(calculateQuote({ text: '   ', robinson: true, fountains: true, rate: 3 }), null);
});

const quote = (text, robinson, fountains) => calculateQuote({ text, robinson, fountains, rate: 3 });

test('countsText for Telegram: Russian plural forms, letters + hearts', () => {
  assert.equal(quote('Мама❤', true, false).countsText, '4 буквы + 1 сердце');
  assert.equal(quote('А', true, false).countsText, '1 буква');
  assert.equal(quote('Любовь', true, false).countsText, '6 букв');
  assert.equal(quote('❤❤', true, false).countsText, '2 сердца');
  assert.equal(quote('Мир❤❤❤❤❤', true, false).countsText, '3 буквы + 5 сердец');
});

test('breakdown of "Мама❤" with both options', () => {
  assert.deepEqual(quote('Мама❤', true, true).breakdown, [
    { label: 'Letters 4 + Hearts 1 (discount applied)', usd: 58 },
    { label: 'Double fountains', usd: 16 },
    { label: 'Robinson club', usd: 5 },
    { label: 'Without pyrotechnics', usd: 79, kind: 'total' },
    { label: 'Pyrotechnics 5 × 8', usd: 40 },
    { label: 'With pyrotechnics', usd: 119, kind: 'total accent' },
  ]);
});

test('breakdown without options has no option rows; only hearts are named as hearts', () => {
  assert.deepEqual(
    quote('❤❤', false, false).breakdown.map((row) => row.label),
    ['Hearts 2 (discount applied)', 'Without pyrotechnics', 'Pyrotechnics 2 × 8', 'With pyrotechnics']
  );
});

test('breakdown rows always add up to both totals', () => {
  for (const text of ['А', 'Мама❤', '❤', 'С днём рождения', 'Мир❤❤❤❤❤', 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя']) {
    for (const robinson of [false, true]) {
      for (const fountains of [false, true]) {
        const { breakdown, prices } = quote(text, robinson, fountains);
        const items = breakdown.filter((row) => !row.kind);
        const pyro = items.pop();
        const withoutPyro = items.reduce((sum, row) => sum + row.usd, 0);
        assert.equal(withoutPyro, prices.usdNo, `${text} ${robinson} ${fountains}: without pyrotechnics`);
        assert.equal(withoutPyro + pyro.usd, prices.usdYes, `${text} ${robinson} ${fountains}: with pyrotechnics`);
      }
    }
  }
});

test('a heart typed on a phone (❤️) costs the same as the ❤ button', () => {
  for (const [robinson, fountains] of [[true, false], [false, false], [false, true], [true, true]]) {
    const button = calculateQuote({ text: 'Мама❤', robinson, fountains, rate: 3.0228 });
    const phone = calculateQuote({ text: 'Мама❤️', robinson, fountains, rate: 3.0228 });
    assert.deepEqual(phone.prices, button.prices);
    assert.equal(phone.countsText, '4 буквы + 1 сердце');
  }
  assert.deepEqual(prices('Мама❤️', true, false, 3.0228), { usdNo: 63, usdYes: 103, bynNo: 191, bynYes: 312 });
});

test('an emoji other than ❤ is one unit priced as a letter', () => {
  const quote = calculateQuote({ text: 'Мама😍', robinson: true, fountains: false, rate: 3.0228 });
  assert.deepEqual(quote.counts, { letters: 5, hearts: 0, units: 5 });
  assert.deepEqual(quote.prices, prices('Мамаа', true, false, 3.0228), 'the same as five letters');
  assert.deepEqual(quote.prices, { usdNo: 58, usdYes: 98, bynNo: 176, bynYes: 297 });
});
