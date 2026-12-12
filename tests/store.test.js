/** @format */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../lib/store.js';

test('get returns the initial data, set merges the changed fields', () => {
  const initial = { rate: undefined, text: '' };
  const store = createStore(initial);
  assert.deepEqual(store.get(), { rate: undefined, text: '' });
  store.set({ rate: 3.02 });
  assert.deepEqual(store.get(), { rate: 3.02, text: '' });
  assert.deepEqual(initial, { rate: undefined, text: '' }, 'the initial object is not changed');
});

test('subscribers get the new and the previous data', () => {
  const store = createStore({ rate: undefined, text: '' });
  const calls = [];
  store.subscribe((state, previous) => calls.push([state.text, previous.text]));
  store.set({ text: 'Мама' });
  store.set({ text: 'Мама❤' });
  assert.deepEqual(calls, [['Мама', ''], ['Мама❤', 'Мама']]);
});

test('no call when the value did not change', () => {
  const store = createStore({ robinson: true });
  let calls = 0;
  store.subscribe(() => calls++);
  store.set({ robinson: true });
  store.set({});
  assert.equal(calls, 0);
  store.set({ robinson: false });
  assert.equal(calls, 1);
});

test('unsubscribe stops the calls', () => {
  const store = createStore({ text: '' });
  let calls = 0;
  const stop = store.subscribe(() => calls++);
  store.set({ text: 'А' });
  stop();
  store.set({ text: 'Б' });
  assert.equal(calls, 1);
});

test('watch runs at once, then only when the selected value changes', () => {
  const store = createStore({ rate: undefined, text: '' });
  const rates = [];
  store.watch((s) => s.rate, (rate) => rates.push(rate));
  store.set({ text: 'Мама' });
  store.set({ rate: 3.02 });
  store.set({ rate: 3.02 });
  store.set({ rate: 3.05, text: '' });
  assert.deepEqual(rates, [undefined, 3.02, 3.05]);
});

test('a value counted in a listener: every listener sees it once, after the change it came from', () => {
  const store = createStore({ text: '', length: 0 });
  store.watch((s) => s.text, (text) => store.set({ length: text.length }));
  const seen = [];
  store.watch((s) => s.text, (text) => seen.push(['text', text, store.get().length]));
  store.watch((s) => s.length, (length) => seen.push(['length', length]));
  store.set({ text: 'Мама' });
  assert.deepEqual(seen, [
    ['text', '', 0],
    ['length', 0],
    ['text', 'Мама', 4],
    ['length', 4],
  ]);
  assert.deepEqual(store.get(), { text: 'Мама', length: 4 });
});
