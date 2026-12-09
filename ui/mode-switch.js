/** @format */
import { input, modeSwitch, modeButtons } from '../state.js';
import { openLettersCheck } from './letters-dialog.js';

function setMode(mode) {
  modeSwitch.dataset.active = mode;
  modeButtons.forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.mode === mode)));
}

function backToPrice() {
  setMode('price');
  input.focus();
}

export function initModeSwitch() {
  modeButtons.forEach((btn) =>
    btn.addEventListener('click', () => {
      setMode(btn.dataset.mode);
      if (btn.dataset.mode === 'letters') openLettersCheck(backToPrice);
    })
  );
}
