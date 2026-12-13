/** @format */
import { createStore } from './lib/store.js';
import { breakdownStartsOpen } from './ui/layout.js';

export const input = document.getElementById('input');
export const clearButton = document.getElementById('inputClear');
export const sendButton = document.getElementById('inputSend');
export const output = document.getElementById('output');
export const defaultPlace = document.getElementById('robinson');
export const defaultPlaceFocus = document.querySelector('.container__controls');
export const doublePyro = document.getElementById('double');
export const heartClick = document.getElementById('heart');
export const modeSwitch = document.querySelector('.mode-switch');
export const modeButtons = modeSwitch.querySelectorAll('.mode-switch__btn');
export const weatherDate = document.getElementById('weatherDate');
export const weatherInfo = document.getElementById('weatherInfo');
export const weatherWhen = document.querySelector('.weather__when');
export const weatherDateFull = document.getElementById('weatherDateFull');
export const weatherDateShort = document.getElementById('weatherDateShort');
export const rateChip = document.getElementById('rate');
export const topbar = document.querySelector('.topbar');
export const mainBlock = document.querySelector('.main');

// App data that the page reacts to: change it with store.set(), listen with store.watch()
export const store = createStore({
  // What the user typed and ticked; the start values come from the page (the browser may restore them)
  text: input.value,
  robinson: defaultPlace.checked,
  fountains: doublePyro.checked,
  rate: undefined, // official NBRB USD rate; undefined until it arrives
  rateDate: '',
  rateStatus: 'loading', // 'loading' | 'ok' | 'error'
  forecast: null, // Open-Meteo daily forecast for the Robinson club
  forecastStatus: 'loading', // 'loading' | 'ok' | 'error'
  weatherDay: '', // the day picked in the weather chip, YYYY-MM-DD
  quote: null, // calculateQuote() for the text, options and rate; counted by a store.watch
  // "Price breakdown" open or closed; open by default only on a tall enough screen
  breakdownOpen: breakdownStartsOpen(window.innerHeight),
});
