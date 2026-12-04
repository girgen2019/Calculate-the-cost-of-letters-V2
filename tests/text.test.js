/** @format */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ruPlural, isoDate, trackName } from '../lib/text.js';

test('ruPlural picks the Russian plural form', () => {
  const letters = (n) => ruPlural(n, 'буква', 'буквы', 'букв');
  assert.equal(letters(1), '1 буква');
  assert.equal(letters(3), '3 буквы');
  assert.equal(letters(5), '5 букв');
  assert.equal(letters(11), '11 букв');
  assert.equal(letters(14), '14 букв');
  assert.equal(letters(21), '21 буква');
  assert.equal(letters(22), '22 буквы');
  assert.equal(letters(111), '111 букв');
});

test('isoDate gives yyyy-mm-dd in local time with leading zeros', () => {
  assert.equal(isoDate(new Date(2026, 0, 5)), '2026-01-05');
  assert.equal(isoDate(new Date(2026, 11, 31, 23, 59)), '2026-12-31');
});

test('trackName cleans a downloaded file name', () => {
  assert.equal(trackName('Shaman - Ты Моя_ef6b968a-243f-4c1a-9b2e-0123456789ab.mp3'), 'Shaman - Ты Моя');
  assert.equal(trackName('my_song_0123456789abcdef.mp3'), 'my song');
  assert.equal(trackName('Song  name.m4a'), 'Song name');
  assert.equal(trackName('Plain'), 'Plain');
});
