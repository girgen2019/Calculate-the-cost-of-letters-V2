/** @format */
import {
  TELEGRAM_RELAY_URL,
  ROBINSON_CLUB,
  WEATHER_CODES,
  FORECAST_DAYS,
  NBRB_USD_RATE_URL,
  PRICE,
  LAYOUT,
} from './config.js?v=20261204j';
import { basePrices, fountainsPrice, robinsonPrice, toByn } from './domain/pricing.js?v=20261201a';
import { HEART, isHeart, parseInscription } from './domain/inscription.js?v=20261120c';
import { el } from './lib/dom.js?v=20261204d';
import { ruPlural } from './lib/text.js?v=20261204g';
import { openSendDialog } from './ui/send-dialog.js?v=20261204m';
import { initModeSwitch } from './ui/mode-switch.js?v=20261204f';
import {
  input,
  defaultPlace,
  defaultPlaceFocus,
  doublePyro,
  heartClick,
  weatherDate,
  weatherInfo,
  state,
} from './state.js?v=20261204b';

initModeSwitch();

doublePyro.addEventListener('change', () => {
  if (!doublePyro.hasAttribute('checked')) {
    doublePyro.setAttribute('checked', true);
    addDoubleFountain();
    onInput();
  } else if (doublePyro.hasAttribute('checked')) {
    doublePyro.removeAttribute('checked');
    addDoubleFountain();
    onInput();
  }
});
defaultPlace.addEventListener('click', () => {
  if (!defaultPlace.hasAttribute('checked')) {
    defaultPlace.setAttribute('checked', true);
    addFiveBaks();
    onInput();
  } else if (defaultPlace.hasAttribute('checked')) {
    defaultPlace.removeAttribute('checked');
    addFiveBaks();
    onInput();
  }
});

// Shows the two prices as cards, the price breakdown, the whole inscription and its letter tiles
// usdNo / usdYes: the base prices without the Robinson club surcharge
function getResult(chars, usdNo, usdYes, counts) {
  const venue = addFiveBaks();
  // BYN in one place, domain/pricing.js; null without a rate ("BYN n/a")
  const bynNo = toByn(usdNo, venue, state.rate);
  const bynYes = toByn(usdYes, venue, state.rate);
  // Snapshot for the "Send" dialog: exactly what the cards show
  state.quote = chars.length
    ? {
        usdNo: usdNo + venue,
        usdYes: usdYes + venue,
        bynNo,
        bynYes,
        counts:
          (counts.letters ? ruPlural(counts.letters, 'буква', 'буквы', 'букв') : '') +
          (counts.letters && counts.hearts ? ' + ' : '') +
          (counts.hearts ? ruPlural(counts.hearts, 'сердце', 'сердца', 'сердец') : ''),
      }
    : null;
  renderResult(
    chars,
    [
      { label: 'Without pyrotechnics', usd: usdNo + venue, byn: bynNo },
      { label: 'With pyrotechnics', usd: usdYes + venue, byn: bynYes, accent: true },
    ],
    breakdownRows(counts, venue, usdNo + venue, usdYes + venue),
    counts
  );
}

// What the viewer sees: price-list items, options and the totals.
// The internal steps of the formula in prepareResult (the 30 USD threshold and rounding up)
// stay under the hood and are not shown as separate lines.
function breakdownRows({ letters, hearts }, venue, totalNo, totalYes) {
  const fountains = addDoubleFountain();
  const pyro = (letters + hearts) * PRICE.PYRO_PER_UNIT;
  // One line for the inscription with the discount (and rounding) already applied:
  // it is whatever the formula gives without the options, so the lines always add up to the totals
  const inscription = totalNo - venue - fountains;
  const label =
    [letters ? `Letters ${letters}` : '', hearts ? `Hearts ${hearts}` : ''].filter(Boolean).join(' + ') +
    ' (discount applied)';
  const rows = [[label, inscription]];
  if (fountains) rows.push(['Double fountains', fountains]);
  if (venue) rows.push(['Robinson club', venue]);
  rows.push(['Without pyrotechnics', totalNo, 'total']);
  rows.push([`Pyrotechnics ${letters + hearts} × ${PRICE.PYRO_PER_UNIT}`, pyro]);
  rows.push(['With pyrotechnics', totalYes, 'total accent']);
  return rows;
}

const formatUsd = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

// counts: { letters, hearts, units } from parseInscription — not counted again here
function renderResult(chars, prices, rows, { letters, hearts, units }) {
  const output = document.getElementById('output');
  if (!chars.length) {
    output.replaceChildren(el('p', 'result__empty', 'Type an inscription to see the price'));
    fitResult();
    return;
  }

  const cards = el('div', 'result__prices');
  prices.forEach((p) => {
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

  const details = el('details', 'breakdown');
  if (state.breakdownOpen === null) state.breakdownOpen = window.innerHeight >= LAYOUT.BREAKDOWN_OPEN_MIN_HEIGHT;
  details.open = state.breakdownOpen;
  details.addEventListener('toggle', () => {
    state.breakdownOpen = details.open;
    fitResult();
  });
  details.appendChild(el('summary', 'breakdown__summary', 'Price breakdown'));
  const table = el('div', 'breakdown__rows');
  rows.forEach(([label, usd, kind]) => {
    const row = el('div', 'breakdown__row' + (kind ? ' ' + kind.split(' ').map((k) => 'breakdown__row--' + k).join(' ') : ''));
    row.append(el('span', '', label), el('span', 'breakdown__usd', (kind ? '' : '+ ') + formatUsd(usd) + ' USD'));
    table.appendChild(row);
  });
  details.appendChild(table);

  const head = el('div', 'letters-group__head');
  head.append(
    el('span', 'letters-group__label', 'Inscription'),
    el('span', 'letters-badge', units + (units > 1 ? ' units' : ' unit')),
    el(
      'span',
      'result__counts',
      letters + (letters === 1 ? ' letter' : ' letters') + (hearts ? ' + ' + hearts + (hearts === 1 ? ' heart' : ' hearts') : '')
    )
  );
  const word = el('div', 'result__word', document.getElementById('input').value.trim());
  const list = el('div', 'letters-list result__letters');
  chars.forEach((ch) =>
    list.appendChild(
      el('span', 'letters-key ' + (isHeart(ch) ? 'letters-key--heart' : 'letters-key--found'), ch)
    )
  );
  const inscription = el('div', 'result__inscription');
  inscription.append(head, word, list);

  output.replaceChildren(cards, details, inscription);
  fitResult();
}

// The result block takes the free height down to the bottom of the window;
// only the letter tiles scroll, so the prices always stay visible
function fitResult() {
  const output = document.getElementById('output');
  const free = window.innerHeight - output.getBoundingClientRect().top - LAYOUT.RESULT_BOTTOM_GAP;
  // Too little room (phone in landscape): no limit, the page scrolls instead (see CSS max-height: 520px)
  output.style.maxHeight = free >= LAYOUT.RESULT_MIN_HEIGHT ? free + 'px' : '';
}
window.addEventListener('resize', fitResult);

// inscription: { chars, letters, hearts } from parseInscription — counted once, in domain/inscription.js
function prepareResult(inscription) {
  const { chars, letters: sumLetters, hearts: sumHearts } = inscription;
  // The formula lives in domain/pricing.js
  const { usdNo: resultNoPyrotechnics, usdYes: resultWithPyrotechnics } = basePrices(
    sumLetters,
    sumHearts,
    doublePyro.checked
  );

  // BYN is counted in getResult with toByn(), together with the Robinson club surcharge
  getResult(
    chars,
    resultNoPyrotechnics,
    resultWithPyrotechnics,
    inscription // letters, hearts and units for the price breakdown, the Telegram text and the result
  );
}

function addDoubleFountain() {
  return fountainsPrice(doublePyro.checked);
}

function addFiveBaks() {
  input.focus();
  return robinsonPrice(defaultPlace.checked);
}

// The text is split into characters in domain/inscription.js
function checkString(str) {
  prepareResult(parseInscription(str));
}

function addHeart() {
  input.value += HEART;
  input.focus();
  onInput();
}

function onInput() {
  // By id, not "the first input on the page": the header has a date input before it
  const text = document.getElementById('input').value;
  document.getElementById('inputClear').hidden = !text;
  // ➤ only when the Telegram relay is configured and there is something to send
  document.getElementById('inputSend').hidden = !TELEGRAM_RELAY_URL || !text.trim();
  checkString(text.trim());
}

document.getElementById('inputSend').addEventListener('click', openSendDialog);

document.getElementById('inputClear').addEventListener('click', () => {
  const field = document.getElementById('input');
  field.value = '';
  onInput();
  field.focus();
});

input.addEventListener('input', onInput);
heartClick.addEventListener('click', addHeart);
onInput(); // first render: the empty-state hint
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
  .catch(() => showRate([el('span', 'chip__muted', 'USD rate unavailable')]));

function getAPI(response) {
  const rate = response.Cur_OfficialRate;
  if (typeof rate !== 'number' || typeof response.Date !== 'string') {
    showRate([el('span', 'chip__muted', 'USD rate unavailable')]);
    return;
  }
  state.rate = rate;
  const dateRateResult = response.Date.slice(0, 10).split('-').reverse().join('.');
  state.rateDate = dateRateResult;
  showRate([
    el('span', 'chip__label', 'USD'),
    el('b', 'chip__value', state.rate.toFixed(4)),
    el('span', 'chip__unit', 'BYN'),
    el('span', 'chip__muted rate__date', dateRateResult),
  ]);
  onInput();
}

function showRate(parts) {
  document.getElementById('rate').replaceChildren(...parts);
  fitUnderHeader();
}

function fitUnderHeader() {
  const header = document.querySelector('.topbar');
  document.querySelector('.main').style.paddingTop = header.offsetHeight + LAYOUT.HEADER_GAP + 'px';
  fitResult();
}
window.addEventListener('resize', fitUnderHeader);
fitUnderHeader();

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
  .then((data) => {
    state.forecast = data.daily;
    weatherDate.min = state.forecast.time[0];
    weatherDate.max = state.forecast.time[state.forecast.time.length - 1];
    weatherDate.value = state.forecast.time[0];
    showWeather(weatherDate.value);
  })
  .catch(() => {
    weatherDate.disabled = true;
    document.querySelector('.weather__when').hidden = true;
    weatherInfo.replaceChildren(el('span', 'chip__muted', 'Forecast unavailable'));
    fitUnderHeader();
  });

weatherDate.addEventListener('change', () => showWeather(weatherDate.value));
weatherDate.addEventListener('click', () => {
  try {
    weatherDate.showPicker();
  } catch (e) {
  }
});

function showWeather(date) {
  const [y, m, d] = date.split('-');
  document.getElementById('weatherDateFull').textContent = `${d}.${m}.${y}`;
  document.getElementById('weatherDateShort').textContent = `${d}.${m}`;

  const i = state.forecast ? state.forecast.time.indexOf(date) : -1;
  if (i < 0) {
    weatherInfo.replaceChildren(el('span', 'chip__muted', 'No forecast'));
    return;
  }
  const [icon, text] = WEATHER_CODES[state.forecast.weather_code[i]] || ['🌡️', 'Unknown'];
  const iconEl = el('span', 'weather__icon', icon);
  iconEl.title = text;
  weatherInfo.replaceChildren(
    iconEl,
    el(
      'b',
      'chip__value',
      `${Math.round(state.forecast.temperature_2m_min[i])}…${Math.round(state.forecast.temperature_2m_max[i])}°C`
    ),
    windPart(Math.round(state.forecast.wind_speed_10m_max[i]))
  );
  fitUnderHeader();
}

// "💨 22 km/h"; on phones only "💨 22" is shown (the unit is hidden by CSS)
function windPart(speed) {
  const wind = el('span', 'chip__muted', `💨 ${speed}`);
  wind.appendChild(el('span', 'chip__unit', ' km/h'));
  return wind;
}
