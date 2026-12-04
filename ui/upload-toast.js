/** @format */
import { TIMING, UPLOAD_ATTEMPTS } from '../config.js?v=20261119b';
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

export async function uploadInBackground(request, file) {
  const what = file.type.startsWith('image/') ? 'Picture' : 'Track';
  const warn = (e) => {
    e.preventDefault();
    e.returnValue = '';
  };
  let wentHidden = document.hidden;
  const onVisibility = () => {
    if (document.hidden) wentHidden = true;
  };
  window.addEventListener('beforeunload', warn);
  document.addEventListener('visibilitychange', onVisibility);
  const stop = () => {
    window.removeEventListener('beforeunload', warn);
    document.removeEventListener('visibilitychange', onVisibility);
  };
  for (let attempt = 1; attempt <= UPLOAD_ATTEMPTS; attempt++) {
    showUploadToast(
      attempt === 1 ? `🎵 Uploading ${what.toLowerCase()}… keep this page open` : `🎵 Resuming ${what.toLowerCase()} upload…`
    );
    try {
      const result = await postToRelay({ ...request, file });
      if (!result.ok) {
        stop();
        showUploadToast(`❌ ${what} not sent: ` + (result.error || 'not accepted'), 'error');
        return;
      }
      stop();
      showUploadToast(`✅ ${what} added to the request in Telegram`, 'ok');
      return;
    } catch (err) {
      if (attempt < UPLOAD_ATTEMPTS && (wentHidden || document.hidden)) {
        showUploadToast(`⏸ ${what} upload paused — it continues when this page is open`);
        if (document.hidden) {
          await new Promise((resolve) => {
            const back = () => {
              if (document.hidden) return;
              document.removeEventListener('visibilitychange', back);
              resolve();
            };
            document.addEventListener('visibilitychange', back);
          });
        }
        wentHidden = false;
        continue;
      }
      stop();
      showUploadToast(`❌ ${what} not sent: ` + (err.message === 'Failed to fetch' || err.message === 'Load failed' ? 'no connection' : err.message), 'error');
      return;
    }
  }
}
