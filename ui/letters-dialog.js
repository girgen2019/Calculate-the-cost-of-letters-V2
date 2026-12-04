/** @format */
import { TIMING } from '../config.js?v=20261204j';
import { findLetters } from '../domain/letters-stock.js?v=20261204c';
import { el } from '../lib/dom.js?v=20261204d';

export function openLettersCheck(onClose) {
  if (document.querySelector('.letters-overlay')) return;

  const overlay = el('div', 'letters-overlay');
  const modal = el('div', 'letters-modal');
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'lettersTitle');

  const header = el('div', 'letters-header');
  const title = el('h2', 'letters-title', 'Checking letters');
  title.id = 'lettersTitle';
  const closeBtn = el('button', 'letters-close', '✕');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Close');
  header.append(title, closeBtn);

  const field = el('input', 'letters-input');
  field.type = 'text';
  field.placeholder = 'Type a word…';
  field.setAttribute('aria-label', 'Word to check');

  const summary = el('p', 'letters-summary');
  const foundGroup = el('div', 'letters-group');
  const missingGroup = el('div', 'letters-group letters-group--missing');

  function renderGroup(group, label, letters, keyClass) {
    const head = el('div', 'letters-group__head');
    head.append(el('span', 'letters-group__label', label), el('span', 'letters-badge', String(letters.length)));
    const list = el('div', 'letters-list');
    letters.forEach((ch) => list.appendChild(el('span', 'letters-key ' + keyClass, ch)));
    if (!letters.length) list.appendChild(el('span', 'letters-empty', '—'));
    group.replaceChildren(head, list);
  }

  function render() {
    const { found, missing } = findLetters(field.value);
    const total = found.length + missing.length;
    if (!total) {
      summary.textContent = 'Type a word to see which letters are in stock';
      summary.className = 'letters-summary';
      foundGroup.hidden = true;
      missingGroup.hidden = true;
      return;
    }
    summary.textContent = missing.length
      ? `${found.length} of ${total} letters in stock`
      : `All ${total} letters are in stock`;
    summary.className = 'letters-summary ' + (missing.length ? 'is-missing' : 'is-ok');
    foundGroup.hidden = false;
    missingGroup.hidden = false;
    renderGroup(foundGroup, 'In stock', found, 'letters-key--found');
    renderGroup(missingGroup, 'Missing', missing, 'letters-key--missing');
  }

  function close() {
    if (overlay.classList.contains('is-closing')) return;
    overlay.classList.add('is-closing');
    const done = () => {
      overlay.remove();
      document.removeEventListener('keydown', onKey);
      onClose?.();
    };
    overlay.addEventListener('animationend', (e) => e.target === overlay && done());
    setTimeout(() => overlay.isConnected && done(), TIMING.DIALOG_CLOSE_FALLBACK_MS);
  }
  function onKey(e) {
    if (e.key === 'Escape') close();
  }

  closeBtn.addEventListener('click', close);
  overlay.addEventListener('click', (e) => e.target === overlay && close());
  document.addEventListener('keydown', onKey);
  field.addEventListener('input', render);

  modal.append(header, field, summary, foundGroup, missingGroup);
  overlay.appendChild(modal);
  document.body.appendChild(overlay);
  render();
  setTimeout(() => field.focus(), TIMING.FOCUS_DELAY_MS);
}
