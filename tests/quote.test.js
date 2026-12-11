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
