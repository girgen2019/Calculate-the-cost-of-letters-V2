/** @format */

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

export const state = {
  rate: undefined,
  rateDate: '',
  quote: null,
  forecast: null,
  breakdownOpen: null,
};
