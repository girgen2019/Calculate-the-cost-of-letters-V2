/** @format */
import { TELEGRAM_RELAY_URL, AUDIO_TYPES } from '../config.js?v=20261119b';

export async function postToRelay(body) {
  const res = await fetch(TELEGRAM_RELAY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body),
  });
  return res.json();
}

export function fileType(file) {
  if (file.type) return file.type;
  return AUDIO_TYPES[(file.name.split('.').pop() || '').toLowerCase()] || '';
}

export const readAsBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(new Error('could not read the file'));
    reader.readAsDataURL(file);
  });
