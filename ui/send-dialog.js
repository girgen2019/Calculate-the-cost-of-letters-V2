/** @format */
import {
  SEND_COOLDOWN_MS,
  MAX_AUDIO_MB,
  MAX_IMAGE_MB,
  ATTACH_ACCEPT,
  MAX_MUSIC_LENGTH,
  TIMING,
} from '../config.js';
import { input, store } from '../state.js';
import { el } from '../lib/dom.js';
import { isoDate, trackName } from '../lib/text.js';
import { postToRelay, fileType, readAsBase64 } from '../api/relay.js';
import { weatherFor } from '../domain/weather.js';
import { uploadInBackground } from './upload-toast.js';

// What the dialog sends: the prices the cards show and the counts text for Telegram
function quoteForSend() {
  const quote = store.get().quote;
  return quote && { ...quote.prices, counts: quote.countsText };
}

export function openSendDialog() {
  const inscription = store.get().text.trim();
  if (!inscription || !store.get().quote || document.querySelector('.letters-overlay')) return;
  let quote = quoteForSend();

  const overlay = el('div', 'letters-overlay');
  const modal = el('div', 'letters-modal send-modal');
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'sendTitle');

  const header = el('div', 'letters-header');
  const title = el('h2', 'letters-title', 'Send to Telegram');
  title.id = 'sendTitle';
  const closeBtn = el('button', 'letters-close', '✕');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Close');
  header.append(title, closeBtn);

  const summary = el('div', 'send-summary');
  const options = el('div', 'send-prices', `Robinson club: ${store.get().robinson ? 'yes' : 'no'}`);
  function toggle(text, checked) {
    const label = el('label', 'toggle');
    const box = el('input', 'toggle__input');
    box.type = 'checkbox';
    box.checked = checked;
    box.setAttribute('role', 'switch');
    label.append(box, el('span', 'toggle__track'), el('span', 'toggle__text', text));
    return { label, box };
  }
  const fountains = toggle('Double fountains', store.get().fountains);
  fountains.box.addEventListener('change', () => {
    store.set({ fountains: fountains.box.checked }); // the page checkbox and the prices follow the store
    quote = quoteForSend();
    showTotal();
  });
  const pyroToggle = toggle('With pyrotechnics', false);
  const pyroInput = pyroToggle.box;
  const toggles = el('div', 'send-toggles');
  toggles.append(fountains.label, pyroToggle.label);
  const total = el('div', 'send-total');
  function showTotal() {
    const pyro = pyroInput.checked;
    const usd = pyro ? quote.usdYes : quote.usdNo;
    const byn = pyro ? quote.bynYes : quote.bynNo;
    total.classList.toggle('send-total--pyro', pyro);
    total.replaceChildren(
      el('span', 'send-total__label', pyro ? 'Total with pyrotechnics' : 'Total without pyrotechnics'),
      el('b', 'send-total__usd', `${usd} USD`),
      el('span', 'send-total__byn', byn === null ? '' : `${byn} BYN`)
    );
  }
  pyroInput.addEventListener('change', showTotal);
  showTotal();
  summary.append(el('div', 'result__word', inscription), options, toggles, total);

  const dateLabel = el('label', 'send-label', 'Event date');
  const dateField = el('span', 'letters-input send-field');
  const dateText = el('input', 'send-date-text');
  dateText.type = 'text';
  dateText.inputMode = 'numeric';
  dateText.maxLength = 10;
  dateText.placeholder = 'dd.mm.yyyy';
  dateText.autocomplete = 'off';
  const dateIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  dateIcon.setAttribute('viewBox', '0 0 24 24');
  dateIcon.setAttribute('aria-hidden', 'true');
  dateIcon.innerHTML = '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>';
  const dateInput = el('input', 'send-date');
  dateInput.type = 'date';
  dateInput.required = true;
  dateInput.min = isoDate(new Date());
  // Use the header weather date only if someone picked a future day there; the header shows today by
  // default, and pre-filling today would make it easy to send the wrong date. Otherwise the field stays empty.
  const headerDate = store.get().weatherDay;
  if (headerDate && headerDate > dateInput.min) dateInput.value = headerDate;
  const showDateText = () => {
    const [y, m, d] = dateInput.value.split('-');
    dateText.value = dateInput.value ? `${d}.${m}.${y}` : '';
  };
  showDateText();
  let dateError = '';
  dateField.append(dateText, dateIcon, dateInput);
  dateLabel.appendChild(dateField);

  const musicLabel = el('label', 'send-label', 'Music');
  const musicInput = el('input', 'letters-input send-field send-music');
  musicInput.type = 'text';
  musicInput.maxLength = MAX_MUSIC_LENGTH;
  musicInput.placeholder = 'Track name or link (optional)';
  musicLabel.appendChild(musicInput);

  let attachment = null;
  let attachmentUrl = '';
  const drop = el('div', 'send-drop');
  const fileInput = el('input', 'send-file');
  fileInput.type = 'file';
  fileInput.accept = ATTACH_ACCEPT;
  const dropHint = el('span', 'send-drop-hint', '🎵 Drop an MP3 or a picture here, or click to choose');
  const preview = el('div', 'send-preview');
  drop.append(fileInput, dropHint, preview);
  const fileError = el('p', 'letters-summary send-file-error');

  function setAttachment(file) {
    fileError.textContent = '';
    if (attachmentUrl) URL.revokeObjectURL(attachmentUrl);
    attachment = null;
    attachmentUrl = '';
    preview.replaceChildren();
    drop.classList.remove('has-file');
    if (!file) return;
    const type = fileType(file);
    const kind = type.startsWith('audio/') ? 'audio' : type.startsWith('image/') ? 'image' : '';
    const limit = kind === 'image' ? MAX_IMAGE_MB : MAX_AUDIO_MB;
    if (!kind) {
      fileError.textContent = 'Only audio (MP3) or a picture';
      return;
    }
    if (file.size > limit * 1024 * 1024) {
      fileError.textContent = `File is too big: max ${limit} MB`;
      return;
    }
    attachment = file;
    attachmentUrl = URL.createObjectURL(file);
    const media = el(kind === 'audio' ? 'audio' : 'img', 'send-preview__media');
    media.src = attachmentUrl;
    if (kind === 'audio') media.controls = true;
    else media.alt = file.name;
    const info = el('span', 'send-preview__name', `${file.name} · ${file.size < 1024 * 1024 ? Math.ceil(file.size / 1024) + ' KB' : (file.size / 1024 / 1024).toFixed(1) + ' MB'}`);
    const remove = el('button', 'send-preview__remove', '✕');
    remove.type = 'button';
    remove.setAttribute('aria-label', 'Remove file');
    remove.addEventListener('click', (e) => {
      e.stopPropagation();
      fileInput.value = '';
      setAttachment(null);
    });
    preview.append(media, info, remove);
    drop.classList.add('has-file');
    // "Shaman - Ты Моя_ef6b968a-243f-….mp3" -> "Shaman - Ты Моя" in the Music field, if it is empty
    if (kind === 'audio' && !musicInput.value.trim()) musicInput.value = trackName(file.name);
  }

  const weatherLine = el('p', 'letters-summary send-weather');
  const honeypot = el('input', 'send-honeypot');
  honeypot.tabIndex = -1;
  honeypot.autocomplete = 'off';
  honeypot.setAttribute('aria-hidden', 'true');

  const status = el('p', 'send-status');
  status.setAttribute('role', 'status');
  const actions = el('div', 'send-actions');
  const cancelBtn = el('button', 'send-btn send-btn--ghost', 'Cancel');
  cancelBtn.type = 'button';
  const sendBtn = el('button', 'send-btn', 'Send ➤');
  sendBtn.type = 'button';
  actions.append(cancelBtn, sendBtn);

  let triedToSend = false;
  function dateProblem() {
    if (dateError) return dateError;
    if (dateInput.value && dateInput.value < dateInput.min) return 'This date has already passed';
    if (!dateInput.value && triedToSend) return 'Choose the event date';
    return '';
  }
  function refresh() {
    const problem = dateProblem();
    const weather = dateInput.value && !problem ? weatherFor(store.get().forecast, dateInput.value) : '';
    weatherLine.textContent =
      problem || weather || (dateInput.value ? 'No forecast for this date yet' : 'Pick the event date');
    weatherLine.classList.toggle('is-error', Boolean(problem));
    dateField.classList.toggle('is-invalid', Boolean(problem));
    sendBtn.disabled = overlay.dataset.busy === '1';
  }

  function close() {
    if (overlay.classList.contains('is-closing')) return;
    overlay.classList.add('is-closing');
    const done = () => {
      overlay.remove();
      if (attachmentUrl) URL.revokeObjectURL(attachmentUrl);
      document.removeEventListener('keydown', onKey);
      input.focus();
    };
    overlay.addEventListener('animationend', (e) => e.target === overlay && done());
    setTimeout(() => overlay.isConnected && done(), TIMING.DIALOG_CLOSE_FALLBACK_MS);
  }
  function onKey(e) {
    if (e.key === 'Escape') close();
  }

  async function send() {
    if (!dateInput.value || dateProblem()) {
      triedToSend = true;
      refresh();
      dateText.focus();
      return;
    }
    let last = 0;
    try {
      last = Number(localStorage.getItem('lastSendAt')) || 0;
    } catch (e) {
      // storage blocked: no client-side cooldown, the relay still limits requests
    }
    const wait = Math.ceil((last + SEND_COOLDOWN_MS - Date.now()) / 1000);
    if (wait > 0) {
      status.textContent = `Please wait ${wait} s before sending again`;
      status.className = 'send-status is-error';
      return;
    }
    overlay.dataset.busy = '1';
    refresh();
    sendBtn.textContent = 'Sending…';
    status.textContent = '';
    const request = {
      inscription,
      eventDate: dateInput.value,
      counts: quote.counts,
      usdNo: quote.usdNo,
      usdYes: quote.usdYes,
      bynNo: quote.bynNo,
      bynYes: quote.bynYes,
      pyro: pyroInput.checked, // Telegram shows only the total that matches it
      robinson: store.get().robinson,
      fountains: store.get().fountains,
      rate: store.get().rate || null,
      rateDate: store.get().rateDate,
      weather: weatherFor(store.get().forecast, dateInput.value),
      music: musicInput.value.trim(),
      website: honeypot.value,
    };
    try {
      const file = attachment
        ? { name: attachment.name, type: fileType(attachment), data: await readAsBase64(attachment) }
        : null;
      const result = await postToRelay(request);
      if (!result.ok) throw new Error(result.error || 'Not sent');
      try {
        localStorage.setItem('lastSendAt', String(Date.now()));
      } catch (e) {
        // ignore
      }
      status.textContent = '✅ Sent to Telegram';
      status.className = 'send-status is-ok';
      // replaceToken: the relay swaps the text message for the track, so the chat gets one message
      if (file) uploadInBackground({ ...request, kind: 'file', replaceToken: result.replaceToken }, file);
      setTimeout(close, attachment ? TIMING.CLOSE_AFTER_SEND_WITH_FILE_MS : TIMING.CLOSE_AFTER_SEND_MS);
    } catch (err) {
      status.textContent = '❌ Not sent: ' + (err.message === 'Failed to fetch' ? 'no connection' : err.message);
      status.className = 'send-status is-error';
      overlay.dataset.busy = '';
      sendBtn.textContent = 'Send ➤';
      refresh();
    }
  }

  closeBtn.addEventListener('click', close);
  cancelBtn.addEventListener('click', close);
  sendBtn.addEventListener('click', send);
  fileInput.addEventListener('change', () => setAttachment(fileInput.files[0] || null));
  drop.addEventListener('click', (e) => {
    if (!attachment && e.target !== fileInput) fileInput.click();
  });
  drop.addEventListener('dragover', (e) => {
    e.preventDefault();
    drop.classList.add('is-over');
  });
  drop.addEventListener('dragleave', () => drop.classList.remove('is-over'));
  drop.addEventListener('drop', (e) => {
    e.preventDefault();
    drop.classList.remove('is-over');
    setAttachment(e.dataTransfer.files[0] || null);
  });
  const realDate = (iso) => {
    const check = new Date(iso + 'T00:00');
    return !isNaN(check) && isoDate(check) === iso;
  };
  dateText.addEventListener('input', () => {
    const digits = dateText.value.replace(/\D/g, '').slice(0, 8);
    dateText.value = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('.');
    dateError = '';
    dateInput.value = '';
    const day = digits.slice(0, 2);
    const month = digits.slice(2, 4);
    if (digits.length === 8) {
      const iso = `${digits.slice(4)}-${month}-${day}`;
      if (realDate(iso)) dateInput.value = iso;
      else dateError = 'There is no such date';
    } else if (digits.length === 6) {
      const iso = `20${digits.slice(4)}-${month}-${day}`;
      if (realDate(iso) && iso >= dateInput.min) dateInput.value = iso;
    }
    refresh();
  });
  dateText.addEventListener('blur', () => {
    if (dateInput.value) showDateText();
  });
  dateInput.addEventListener('change', () => {
    dateError = '';
    showDateText();
    refresh();
  });
  dateInput.addEventListener('click', () => {
    try {
      dateInput.showPicker();
    } catch (e) {
    }
  });
  overlay.addEventListener('click', (e) => e.target === overlay && close());
  document.addEventListener('keydown', onKey);

  modal.append(header, summary, dateLabel, weatherLine, musicLabel, drop, fileError, honeypot, status, actions);
  overlay.appendChild(modal);
  document.body.appendChild(overlay);
  refresh();
  setTimeout(() => dateText.focus(), TIMING.FOCUS_DELAY_MS);
}
