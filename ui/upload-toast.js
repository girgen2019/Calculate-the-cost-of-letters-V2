/** @format */
import { TIMING, UPLOAD_ATTEMPTS, UPLOAD_RETRY_DELAYS_MS } from '../config.js?v=20261204j';
import { el } from '../lib/dom.js?v=20261204d';
import { postToRelay } from '../api/relay.js?v=20261204h';

function showUploadToast(text, kind, retry) {
  let toast = document.querySelector('.send-toast');
  if (!toast) {
    toast = el('div', 'send-toast');
    toast.setAttribute('role', 'status');
    document.body.appendChild(toast);
  }
  clearTimeout(toast.hideTimer);
  toast.className = 'send-toast' + (kind ? ' is-' + kind : '') + (retry ? ' has-actions' : '');
  toast.replaceChildren(el('span', 'send-toast__text', text));
  if (retry) {
    const retryBtn = el('button', 'send-btn send-toast__retry', 'Retry');
    retryBtn.type = 'button';
    retryBtn.addEventListener('click', retry);
    const closeBtn = el('button', 'send-toast__close', '✕');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Close');
    closeBtn.addEventListener('click', () => toast.remove());
    toast.append(retryBtn, closeBtn);
    return;
  }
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
  const failed = (why) =>
    showUploadToast(
      `❌ The request is in Telegram, but the ${what.toLowerCase()} did not arrive: ${why}`,
      'error',
      () => uploadInBackground(request, file)
    );
  for (let attempt = 1; attempt <= UPLOAD_ATTEMPTS; attempt++) {
    showUploadToast(
      attempt === 1 ? `🎵 Uploading ${what.toLowerCase()}… keep this page open` : `🎵 Resuming ${what.toLowerCase()} upload…`
    );
    try {
      const result = await postToRelay({ ...request, file });
      stop();
      if (!result.ok) {
        failed(result.error || 'not accepted');
        return;
      }
      showUploadToast(`✅ ${what} added to the request in Telegram`, 'ok');
      return;
    } catch (err) {
      if (attempt === UPLOAD_ATTEMPTS) {
        stop();
        failed(reason(err));
        return;
      }
      showUploadToast(`⏸ Connection lost — the ${what.toLowerCase()} upload will continue by itself`);
      await untilVisible();
      await untilOnline();
      await pause(UPLOAD_RETRY_DELAYS_MS[attempt - 1] ?? UPLOAD_RETRY_DELAYS_MS.at(-1));
    }
  }
}
