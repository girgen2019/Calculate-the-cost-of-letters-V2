/** @format */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../lib/store.js';
import { calculateQuote, keepQuoteCounted } from '../domain/quote.js';

// The same fields as the app store in state.js, without the page
function appStore(fields = {}) {
  const store = createStore({
    text: '',
    robinson: true,
    fountains: false,
    rate: undefined,
    rateDate: '',
    weatherDay: '',
    breakdownOpen: false,
    quote: null,
    ...fields,
  });
  keepQuoteCounted(store);
  return store;
}

const prices = (store) => store.get().quote?.prices ?? null;

test('the quote is counted at once from the start values', () => {
  assert.equal(appStore().get().quote, null, 'empty text: no quote');
  assert.deepEqual(prices(appStore({ text: 'Мама❤', rate: 3.0482 })), { usdNo: 63, usdYes: 103, bynNo: 192, bynYes: 314 });
});

test('the quote follows the text, both options and the rate', () => {
  const store = appStore();
  store.set({ text: 'Мама❤' });
  assert.deepEqual(prices(store), { usdNo: 63, usdYes: 103, bynNo: null, bynYes: null }, 'no rate yet: BYN n/a');
  store.set({ rate: 3.0482 });
  assert.deepEqual(prices(store), { usdNo: 63, usdYes: 103, bynNo: 192, bynYes: 314 }, 'the rate arrived');
  store.set({ robinson: false });
  assert.deepEqual(prices(store), { usdNo: 58, usdYes: 98, bynNo: 177, bynYes: 299 });
  store.set({ fountains: true });
  assert.deepEqual(prices(store), { usdNo: 74, usdYes: 114, bynNo: 226, bynYes: 348 });
  store.set({ text: '   ' });
  assert.equal(store.get().quote, null, 'only spaces: no quote');
});

test('the quote is the same as calculateQuote() for the store fields', () => {
  const store = appStore({ rate: 2.9876 });
  for (const text of ['А', 'Мама❤', '❤❤', 'С днём рождения', ' Love  you❤ ']) {
    for (const robinson of [false, true]) {
      for (const fountains of [false, true]) {
        store.set({ text, robinson, fountains });
        assert.deepEqual(store.get().quote, calculateQuote({ text, robinson, fountains, rate: 2.9876 }), text);
      }
    }
  }
});

test('other fields do not count the quote again', () => {
  const store = appStore({ text: 'Мама', rate: 3 });
  const quote = store.get().quote;
  store.set({ weatherDay: '2027-06-15', breakdownOpen: true, rateDate: '12.12.2026' });
  assert.equal(store.get().quote, quote, 'the same object: nothing was counted');
});

test('a listener of the quote gets it once per change, already matching the new text', () => {
  const store = appStore({ rate: 3 });
  const seen = [];
  store.watch((s) => s.quote, (quote) => seen.push([store.get().text, quote && quote.counts.units]));
  store.set({ text: 'Мама' });
  store.set({ text: 'Мама❤' });
  store.set({ robinson: false });
  store.set({ text: '' });
  assert.deepEqual(seen, [
    ['', null],
    ['Мама', 4],
    ['Мама❤', 5],
    ['Мама❤', 5],
    ['', null],
  ]);
});
