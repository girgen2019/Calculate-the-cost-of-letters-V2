/** @format */
import {
  TELEGRAM_RELAY_URL,
  ROBINSON_CLUB,
  FORECAST_DAYS,
  NBRB_USD_RATE_URL,
  LAYOUT,
} from './config.js';
import { calculateQuote } from './domain/quote.js';
import { HEART, isHeart } from './domain/inscription.js';
import { el } from './lib/dom.js';
import { dayWeather } from './domain/weather.js';
import { openSendDialog } from './ui/send-dialog.js';
import { initModeSwitch } from './ui/mode-switch.js';
import {
  input,
  clearButton,
  sendButton,
  output,
  defaultPlace,
  defaultPlaceFocus,
  doublePyro,
  heartClick,
  weatherDate,
  weatherInfo,
  weatherWhen,
  weatherDateFull,
  weatherDateShort,
  rateChip,
  topbar,
  mainBlock,
  store,
} from './state.js';

initModeSwitch();

// The fields only write to the store; the page reacts in the store.watch calls below
function onOptionChange(e) {
  store.set({ robinson: defaultPlace.checked, fountains: doublePyro.checked });
  if (e.isTrusted) input.focus();
}
doublePyro.addEventListener('change', onOptionChange);
defaultPlace.addEventListener('change', onOptionChange);

const formatUsd = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function priceCards({ usdNo, usdYes, bynNo, bynYes }) {
  const cards = el('div', 'result__prices');
  [
    { label: 'Without pyrotechnics', usd: usdNo, byn: bynNo },
    { label: 'With pyrotechnics', usd: usdYes, byn: bynYes, accent: true },
  ].forEach((p) => {
    const card = el('div', 'price-card' + (p.accent ? ' price-card--accent' : ''));
    const usd = el('div', 'price-card__usd');
    usd.append(el('b', '', String(p.usd)), el('span', '', ' USD'));
    card.append(
      el('div', 'price-card__label', p.label),
      usd,
      el('div', 'price-card__byn', p.byn === null ? 'BYN n/a' : p.byn + ' BYN')
    );
    cards.appendChild(card);
  });
  return cards;
}

function breakdownBlock(rows) {
  const details = el('details', 'breakdown');
  details.open = store.get().breakdownOpen;
  details.addEventListener('toggle', () => {
    store.set({ breakdownOpen: details.open }); // kept for the next quote
    fitResult();
  });
  details.appendChild(el('summary', 'breakdown__summary', 'Price breakdown'));
  const table = el('div', 'breakdown__rows');
  rows.forEach(({ label, usd, kind }) => {
    const modifiers = kind ? kind.split(' ').map((k) => ' breakdown__row--' + k).join('') : '';
    const row = el('div', 'breakdown__row' + modifiers);
    row.append(el('span', '', label), el('span', 'breakdown__usd', (kind ? '' : '+ ') + formatUsd(usd) + ' USD'));
    table.appendChild(row);
  });
  details.appendChild(table);
  return details;
}

function inscriptionBlock(chars, { letters, hearts, units }) {
  const head = el('div', 'letters-group__head');
  head.append(
    el('span', 'letters-group__label', 'Inscription'),
    el('span', 'letters-badge', plural(units, 'unit')),
    el('span', 'result__counts', plural(letters, 'letter') + (hearts ? ' + ' + plural(hearts, 'heart') : ''))
  );
  const list = el('div', 'letters-list result__letters');
  chars.forEach((ch) =>
    list.appendChild(el('span', 'letters-key ' + (isHeart(ch) ? 'letters-key--heart' : 'letters-key--found'), ch))
  );
  const block = el('div', 'result__inscription');
  block.append(head, el('div', 'result__word', input.value.trim()), list);
  return block;
}

function renderResult(quote) {
  if (!quote) output.replaceChildren(el('p', 'result__empty', 'Type an inscription to see the price'));
  else output.replaceChildren(priceCards(quote.prices), breakdownBlock(quote.breakdown), inscriptionBlock(quote.chars, quote.counts));
  fitResult();
}

// The result block takes the free height down to the bottom of the window;
// only the letter tiles scroll, so the prices always stay visible
function fitResult() {
  const free = window.innerHeight - output.getBoundingClientRect().top - LAYOUT.RESULT_BOTTOM_GAP;
  // Too little room (phone in landscape): no limit, the page scrolls instead (see CSS max-height: 520px)
  output.style.maxHeight = free >= LAYOUT.RESULT_MIN_HEIGHT ? free + 'px' : '';
}
window.addEventListener('resize', fitResult);

function addHeart() {
  store.set({ text: store.get().text + HEART });
  input.focus();
}

sendButton.addEventListener('click', openSendDialog);

clearButton.addEventListener('click', () => {
  store.set({ text: '' });
  input.focus();
});

input.addEventListener('input', () => store.set({ text: input.value }));
heartClick.addEventListener('click', addHeart);

// The fields show what is in the store (the heart button, the clear button and the send dialog change it there)
store.watch((s) => s.text, (text) => {
  if (input.value !== text) input.value = text;
});
store.watch((s) => s.robinson, (on) => (defaultPlace.checked = on));
store.watch((s) => s.fountains, (on) => (doublePyro.checked = on));

// ✕ when there is any text; ➤ only when the Telegram relay is configured and there is something to send
store.watch((s) => s.text, (text) => {
  clearButton.hidden = !text;
  sendButton.hidden = !TELEGRAM_RELAY_URL || !text.trim();
});

// The quote is counted again whenever the text, an option or the rate changes
store.watch(
  (s) => [s.text, s.robinson, s.fountains, s.rate].join('|'),
  () => {
    const { text, robinson, fountains, rate } = store.get();
    store.set({ quote: calculateQuote({ text, robinson, fountains, rate }) });
  }
);
// First render (the empty-state hint), then again for every new quote
store.watch((s) => s.quote, renderResult);
// The breakdown on the screen follows the store (its toggle event writes the same value back: no change)
store.watch((s) => s.breakdownOpen, (open) => {
  const details = output.querySelector('.breakdown');
  if (details) details.open = open;
});
defaultPlaceFocus.addEventListener('fullscreenchange', () => {
  input.focus();
});

// =====API

fetch(NBRB_USD_RATE_URL)
  .then((rates) => {
    if (!rates.ok) throw new Error('NBRB API status ' + rates.status);
    return rates.json();
  })
  .then((rates) => getAPI(rates))
  .catch(() => store.set({ rateStatus: 'error' }));

function getAPI(response) {
  const rate = response.Cur_OfficialRate;
  if (typeof rate !== 'number' || typeof response.Date !== 'string') {
    store.set({ rateStatus: 'error' });
    return;
  }
  const rateDate = response.Date.slice(0, 10).split('-').reverse().join('.');
  // One change: the rate chip and the prices are drawn again by their store.watch
  store.set({ rate, rateDate, rateStatus: 'ok' });
}

function rateParts({ rate, rateDate, rateStatus }) {
  if (rateStatus === 'loading') return ['Loading rate…'];
  if (rateStatus === 'error') return [el('span', 'chip__muted', 'USD rate unavailable')];
  return [
    el('span', 'chip__label', 'USD'),
    el('b', 'chip__value', rate.toFixed(4)),
    el('span', 'chip__unit', 'BYN'),
    el('span', 'chip__muted rate__date', rateDate),
  ];
}

function showRate() {
  rateChip.replaceChildren(...rateParts(store.get()));
  fitUnderHeader();
}

function fitUnderHeader() {
  mainBlock.style.paddingTop = topbar.offsetHeight + LAYOUT.HEADER_GAP + 'px';
  fitResult();
}
window.addEventListener('resize', fitUnderHeader);
// The rate chip follows the store (this first call also fits the page under the header)
store.watch((s) => [s.rateStatus, s.rate, s.rateDate].join('|'), showRate);

// =====WEATHER (location and codes are in config.js)


fetch(
  'https://api.open-meteo.com/v1/forecast' +
    `?latitude=${ROBINSON_CLUB.lat}&longitude=${ROBINSON_CLUB.lon}` +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,wind_speed_10m_max' +
    `&timezone=Europe%2FMinsk&forecast_days=${FORECAST_DAYS}`
)
  .then((res) => {
    if (!res.ok) throw new Error('Open-Meteo status ' + res.status);
    return res.json();
  })
  .then((data) => store.set({ forecast: data.daily, forecastStatus: 'ok' }))
  .catch(() => store.set({ forecastStatus: 'error' }));

// The weather chip follows the store: the date range comes from the forecast days
function showForecast({ forecast, forecastStatus }) {
  if (forecastStatus === 'loading') return; // "Loading…" from index.html
  if (forecastStatus === 'error') {
    weatherDate.disabled = true;
    weatherWhen.hidden = true;
    weatherInfo.replaceChildren(el('span', 'chip__muted', 'Forecast unavailable'));
    fitUnderHeader();
    return;
  }
  weatherDate.min = forecast.time[0];
  weatherDate.max = forecast.time[forecast.time.length - 1];
  // Keep the picked day if the forecast still has it, otherwise start from the first day
  const { weatherDay } = store.get();
  if (forecast.time.includes(weatherDay)) showWeather(weatherDay);
  else store.set({ weatherDay: forecast.time[0] }); // drawn by the weatherDay watch below
}
store.watch((s) => (s.forecastStatus === 'ok' ? s.forecast : s.forecastStatus), () => showForecast(store.get()));

store.watch((s) => s.weatherDay, (day) => day && showWeather(day));

// The calendar only writes the picked day to the store
weatherDate.addEventListener('change', () => {
  if (weatherDate.value) store.set({ weatherDay: weatherDate.value });
});
weatherDate.addEventListener('click', () => {
  try {
    weatherDate.showPicker();
  } catch (e) {
  }
});

function showWeather(date) {
  weatherDate.value = date;
  const [y, m, d] = date.split('-');
  weatherDateFull.textContent = `${d}.${m}.${y}`;
  weatherDateShort.textContent = `${d}.${m}`;

  const day = dayWeather(store.get().forecast, date);
  if (!day) {
    weatherInfo.replaceChildren(el('span', 'chip__muted', 'No forecast'));
    return;
  }
  const iconEl = el('span', 'weather__icon', day.icon);
  iconEl.title = day.text || 'Unknown';
  weatherInfo.replaceChildren(iconEl, el('b', 'chip__value', `${day.min}…${day.max}°C`), windPart(day.wind));
  fitUnderHeader();
}

// "💨 22 km/h"; on phones only "💨 22" is shown (the unit is hidden by CSS)
function windPart(speed) {
  const wind = el('span', 'chip__muted', `💨 ${speed}`);
  wind.appendChild(el('span', 'chip__unit', ' km/h'));
  return wind;
}
