/** @format */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findLetters } from '../domain/letters-stock.js';
import { STOCK_LETTERS } from '../config.js';

const stock = ['а', 'б', 'б', 'в'];

test('all letters are in stock', () => {
  assert.deepEqual(findLetters('баб', stock), { found: ['б', 'а', 'б'], missing: [] });
});

test('a letter that is not in stock goes to missing', () => {
  assert.deepEqual(findLetters('гав', stock), { found: ['а', 'в'], missing: ['г'] });
});

test('extra copies of a letter go to missing', () => {
  assert.deepEqual(findLetters('ббб', stock), { found: ['б', 'б'], missing: ['б'] });
});

test('spaces are ignored and upper case is the same letter', () => {
  assert.deepEqual(findLetters(' А Б ', stock), { found: ['а', 'б'], missing: [] });
});

test('empty text gives empty lists', () => {
  assert.deepEqual(findLetters('', stock), { found: [], missing: [] });
  assert.deepEqual(findLetters('   ', stock), { found: [], missing: [] });
});

test('the stock list itself is not changed', () => {
  findLetters('ббб', stock);
  assert.deepEqual(stock, ['а', 'б', 'б', 'в']);
});

test('without a second argument the real stock from config.js is used', () => {
  assert.deepEqual(findLetters('Нёбо Б'), { found: ['н', 'б', 'о'], missing: ['ё', 'б'] });
  assert.equal(findLetters('е'.repeat(STOCK_LETTERS.filter((c) => c === 'е').length + 1)).missing.length, 1);
});

test('a phone heart ❤️ and an emoji are one missing tile each, with no invisible piece', () => {
  assert.deepEqual(findLetters('ба❤️', stock), { found: ['б', 'а'], missing: ['❤'] });
  assert.deepEqual(findLetters('в😍', stock), { found: ['в'], missing: ['😍'] });
});
