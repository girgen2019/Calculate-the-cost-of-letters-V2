/** @format */

export const input = document.getElementById('input');
export const defaultPlace = document.getElementById('robinson');
export const defaultPlaceFocus = document.querySelector('.container__controls');
export const doublePyro = document.getElementById('double');
export const heartClick = document.getElementById('heart');
export const modeSwitch = document.querySelector('.mode-switch');
export const modeButtons = modeSwitch.querySelectorAll('.mode-switch__btn');
export const weatherDate = document.getElementById('weatherDate');
export const weatherInfo = document.getElementById('weatherInfo');

export const state = {
  rate: undefined,
  rateDate: '',
  quote: null,
  forecast: null,
  breakdownOpen: null,
};
