/** @format */
import { TIMING, UPLOAD_ATTEMPTS, UPLOAD_RETRY_DELAYS_MS } from '../config.js?v=20261204j';
import { el } from '../lib/dom.js?v=20261204d';
import { postToRelay } from '../api/relay.js?v=20261204h';

function showUploadToast(text, kind) {
  let toast = document.querySelector('.send-toast');
  if (!toast) {
    toast = el('div', 'send-toast');
    toast.setAttribute('role', 'status');
    document.body.appendChild(toast);
  }
  clearTimeout(toast.hideTimer);
  toast.textContent = text;
  toast.className = 'send-toast' + (kind ? ' is-' + kind : '');
  if (kind) toast.hideTimer = setTimeout(() => toast.remove(), kind === 'ok' ? TIMING.TOAST_OK_MS : TIMING.TOAST_ERROR_MS);
}

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function untilVisible() {
  if (!document.hidden) return Promise.resolve();
  return new Promise((resolve) => {
    const back = () => {
      if (document.hidden) return;
      document.removeEventListener('visibilitychange', back);
      resolve();
    };
    document.addEventListener('visibilitychange', back);
  });
}

function untilOnline() {
  if (navigator.onLine !== false) return Promise.resolve();
  return new Promise((resolve) => window.addEventListener('online', resolve, { once: true }));
}

const reason = (err) =>
  /failed to fetch|load failed|network/i.test(err.message) ? 'no connection' : err.message;

export async function uploadInBackground(request, file) {
  const what = file.type.startsWith('image/') ? 'Picture' : 'Track';
  const warn = (e) => {
    e.preventDefault();
    e.returnValue = '';
  };
  window.addEventListener('beforeunload', warn);
  const stop = () => window.removeEventListener('beforeunload', warn);
  for (let attempt = 1; attempt <= UPLOAD_ATTEMPTS; attempt++) {
    showUploadToast(
      attempt === 1 ? `🎵 Uploading ${what.toLowerCase()}… keep this page open` : `🎵 Resuming ${what.toLowerCase()} upload…`
    );
    try {
      const result = await postToRelay({ ...request, file });
      stop();
      if (!result.ok) {
        showUploadToast(`❌ ${what} not sent: ` + (result.error || 'not accepted'), 'error');
        return;
      }
      showUploadToast(`✅ ${what} added to the request in Telegram`, 'ok');
      return;
    } catch (err) {
      if (attempt === UPLOAD_ATTEMPTS) {
        stop();
        showUploadToast(`❌ ${what} not sent: ` + reason(err), 'error');
        return;
      }
      showUploadToast(`⏸ Connection lost — the ${what.toLowerCase()} upload will continue by itself`);
      await untilVisible();
      await untilOnline();
      await pause(UPLOAD_RETRY_DELAYS_MS[attempt - 1] ?? UPLOAD_RETRY_DELAYS_MS.at(-1));
    }
  }
}
