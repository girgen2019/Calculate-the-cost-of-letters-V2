/** @format */
// Page layout: how much room the blocks get. Elements come in as arguments,
// so this file does not touch the page on import and is tested in Node.
import { LAYOUT } from '../config.js';

// The result block takes the free height down to the bottom of the window;
// only the letter tiles scroll, so the prices always stay visible.
// Too little room (phone in landscape): no limit (''), the page scrolls instead (see CSS max-height: 520px)
export function resultMaxHeight(windowHeight, resultTop) {
  const free = windowHeight - resultTop - LAYOUT.RESULT_BOTTOM_GAP;
  return free >= LAYOUT.RESULT_MIN_HEIGHT ? free + 'px' : '';
}

// Applies resultMaxHeight to the result block (window height is a parameter only for the tests)
export function fitResult(output, windowHeight = window.innerHeight) {
  output.style.maxHeight = resultMaxHeight(windowHeight, output.getBoundingClientRect().top);
}

// The header is fixed on top of the page: the form starts below it, plus a small gap
export function headerPadding(headerHeight) {
  return headerHeight + LAYOUT.HEADER_GAP + 'px';
}

// The header height changes (rate or weather loaded, window resized): move the form, then refit the result under it
export function fitUnderHeader({ topbar, mainBlock, output }, windowHeight = window.innerHeight) {
  mainBlock.style.paddingTop = headerPadding(topbar.offsetHeight);
  fitResult(output, windowHeight);
}

// The price breakdown starts open only on tall windows; on smaller ones it starts closed
export function breakdownStartsOpen(windowHeight) {
  return windowHeight >= LAYOUT.BREAKDOWN_OPEN_MIN_HEIGHT;
}

// One resize handler for the whole page: fitUnderHeader already refits the result,
// so a second handler only for the result would count it twice on every resize
export function initLayout(page, win = window) {
  win.addEventListener('resize', () => fitUnderHeader(page, win.innerHeight));
}

// The price breakdown on the screen follows store.breakdownOpen. Its own toggle event
// writes the same value back to the store: nothing changes, so there is no loop
export function keepBreakdownInSync(store, output) {
  return store.watch(
    (s) => s.breakdownOpen,
    (open) => {
      const details = output.querySelector('.breakdown');
      if (details) details.open = open;
    }
  );
}

// After leaving fullscreen (e.g. the background video opened fullscreen) the cursor goes back
// into the inscription field. The event is listened to on the document: an element only gets it
// when it or something inside it goes fullscreen. Browser F11 is not this mode: no event then
export function focusAfterFullscreen(doc, input) {
  doc.addEventListener('fullscreenchange', () => {
    if (!doc.fullscreenElement) input.focus();
  });
}
