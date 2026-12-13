/** @format */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LAYOUT } from '../config.js';
import { createStore } from '../lib/store.js';
import { resultMaxHeight, fitResult, headerPadding, fitUnderHeader, initLayout, breakdownStartsOpen, keepBreakdownInSync, focusAfterFullscreen } from '../ui/layout.js';

test('the result block reaches down to the bottom of the window, minus the gap', () => {
  // 900 px window, result starts at 300 px: 900 - 300 - 16 = 584
  assert.equal(resultMaxHeight(900, 300), 900 - 300 - LAYOUT.RESULT_BOTTOM_GAP + 'px');
  assert.equal(resultMaxHeight(900, 300), '584px');
});

test('exactly the minimum height still gets a limit', () => {
  const top = 400;
  const windowHeight = top + LAYOUT.RESULT_BOTTOM_GAP + LAYOUT.RESULT_MIN_HEIGHT;
  assert.equal(resultMaxHeight(windowHeight, top), LAYOUT.RESULT_MIN_HEIGHT + 'px');
});

test('less room than the minimum (phone in landscape): no limit, the page scrolls', () => {
  const top = 400;
  const windowHeight = top + LAYOUT.RESULT_BOTTOM_GAP + LAYOUT.RESULT_MIN_HEIGHT - 1;
  assert.equal(resultMaxHeight(windowHeight, top), '');
  // result below the bottom of the window: free height is negative
  assert.equal(resultMaxHeight(360, 500), '');
});

test('the form starts below the header, plus the gap', () => {
  // 56 px header + 12 px gap
  assert.equal(headerPadding(56), 56 + LAYOUT.HEADER_GAP + 'px');
  assert.equal(headerPadding(56), '68px');
  // a taller header (more lines on a narrow screen) moves the form down by the same amount
  assert.equal(headerPadding(104), '116px');
});

test('the price breakdown starts open only on windows at least 900 px tall', () => {
  assert.equal(LAYOUT.BREAKDOWN_OPEN_MIN_HEIGHT, 900);
  assert.equal(breakdownStartsOpen(1080), true); // desktop monitor
  assert.equal(breakdownStartsOpen(900), true); // exactly the threshold
  assert.equal(breakdownStartsOpen(899), false);
  assert.equal(breakdownStartsOpen(768), false); // laptop
});

test('fitResult sets the height limit on the result block, and removes it when there is no room', () => {
  // a stand-in for the result element: only what fitResult reads and writes
  const output = { style: { maxHeight: '' }, getBoundingClientRect: () => ({ top: 300 }) };
  fitResult(output, 900);
  assert.equal(output.style.maxHeight, '584px');
  // the window got lower (phone turned to landscape): the old limit is removed, not kept
  fitResult(output, 400);
  assert.equal(output.style.maxHeight, '');
});

test('fitUnderHeader moves the form below the header and refits the result', () => {
  const topbar = { offsetHeight: 56 };
  const mainBlock = { style: { paddingTop: '' } };
  // the result starts lower when the form is pushed down: it reads its top after the padding is set
  const output = { style: { maxHeight: '' }, getBoundingClientRect: () => ({ top: parseInt(mainBlock.style.paddingTop) + 200 }) };
  fitUnderHeader({ topbar, mainBlock, output }, 900);
  assert.equal(mainBlock.style.paddingTop, '68px');
  assert.equal(output.style.maxHeight, 900 - 268 - LAYOUT.RESULT_BOTTOM_GAP + 'px');
  // a taller header: the form and the result move down, the result gets less height
  topbar.offsetHeight = 104;
  fitUnderHeader({ topbar, mainBlock, output }, 900);
  assert.equal(mainBlock.style.paddingTop, '116px');
  assert.equal(output.style.maxHeight, 900 - 316 - LAYOUT.RESULT_BOTTOM_GAP + 'px');
});

test('initLayout adds one resize handler that refits the header gap and the result', () => {
  const handlers = [];
  const win = { innerHeight: 900, addEventListener: (type, fn) => handlers.push({ type, fn }) };
  const page = {
    topbar: { offsetHeight: 56 },
    mainBlock: { style: { paddingTop: '' } },
    output: { style: { maxHeight: '' }, getBoundingClientRect: () => ({ top: 300 }) },
  };
  initLayout(page, win);
  assert.deepEqual(handlers.map((h) => h.type), ['resize']);
  // the window gets lower: one resize sets both the form padding and the result height
  win.innerHeight = 800;
  handlers[0].fn();
  assert.equal(page.mainBlock.style.paddingTop, '68px');
  assert.equal(page.output.style.maxHeight, 800 - 300 - LAYOUT.RESULT_BOTTOM_GAP + 'px');
});

// A stand-in for the result block: querySelector('.breakdown') gives the breakdown,
// or null before the first quote (there is no breakdown on the screen yet)
function resultWith(details) {
  return { querySelector: (selector) => (selector === '.breakdown' ? details : null) };
}

test('the breakdown on the screen opens and closes when the store changes', () => {
  const store = createStore({ breakdownOpen: false });
  const details = { open: false };
  keepBreakdownInSync(store, resultWith(details));
  store.set({ breakdownOpen: true });
  assert.equal(details.open, true);
  store.set({ breakdownOpen: false });
  assert.equal(details.open, false);
});

test('the first sync puts the store value on the screen at once', () => {
  const store = createStore({ breakdownOpen: true });
  const details = { open: false };
  keepBreakdownInSync(store, resultWith(details));
  assert.equal(details.open, true);
});

test('no quote yet (no breakdown on the screen): the store still changes, nothing breaks', () => {
  const store = createStore({ breakdownOpen: false });
  keepBreakdownInSync(store, resultWith(null));
  assert.doesNotThrow(() => store.set({ breakdownOpen: true }));
  assert.equal(store.get().breakdownOpen, true);
});

test('after unsubscribing, the breakdown no longer follows the store', () => {
  const store = createStore({ breakdownOpen: false });
  const details = { open: false };
  const stop = keepBreakdownInSync(store, resultWith(details));
  stop();
  store.set({ breakdownOpen: true });
  assert.equal(details.open, false);
});

test('a user click writes the same value back: one change, no loop', () => {
  const store = createStore({ breakdownOpen: false });
  const details = { open: false };
  keepBreakdownInSync(store, resultWith(details));
  let changes = 0;
  store.subscribe(() => changes++);
  // what the toggle event in js_App-calc.js does: the browser has opened it, the store gets the value
  details.open = true;
  store.set({ breakdownOpen: details.open });
  // the sync then sets the same value on the screen; writing it back again changes nothing
  store.set({ breakdownOpen: details.open });
  assert.equal(details.open, true);
  assert.equal(changes, 1);
});

test('leaving fullscreen puts the cursor back into the inscription field; entering it does not', () => {
  const handlers = {};
  const doc = { fullscreenElement: null, addEventListener: (type, fn) => (handlers[type] = fn) };
  let focused = 0;
  const input = { focus: () => focused++ };
  focusAfterFullscreen(doc, input);
  assert.deepEqual(Object.keys(handlers), ['fullscreenchange']);
  // entering fullscreen: something is fullscreen now, the field is not focused
  doc.fullscreenElement = { tagName: 'VIDEO' };
  handlers.fullscreenchange();
  assert.equal(focused, 0);
  // leaving it: nothing is fullscreen, the cursor goes back into the field
  doc.fullscreenElement = null;
  handlers.fullscreenchange();
  assert.equal(focused, 1);
});
