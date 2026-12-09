/** @format */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayWeather, weatherFor } from '../domain/weather.js';

const forecast = {
  time: ['2026-12-04', '2026-12-05'],
  weather_code: [61, 12345],
  temperature_2m_min: [-0.4, -11.2],
  temperature_2m_max: [2.4, 1.6],
  wind_speed_10m_max: [20.6, 28.1],
};

test('a day from the forecast: icon, conditions, rounded min…max and wind', () => {
  assert.equal(weatherFor(forecast, '2026-12-04'), '🌧️ Light rain, 0…2°C, wind 21 km/h');
});

test('an unknown weather code still gives the temperature and the wind', () => {
  assert.equal(weatherFor(forecast, '2026-12-05'), '🌡️ , -11…2°C, wind 28 km/h');
});

test('a date outside the forecast or no forecast at all gives an empty string', () => {
  assert.equal(weatherFor(forecast, '2027-06-15'), '');
  assert.equal(weatherFor(null, '2026-12-04'), '');
});

test('dayWeather gives the parts of one day, rounded', () => {
  assert.deepEqual(dayWeather(forecast, '2026-12-04'), { icon: '🌧️', text: 'Light rain', min: 0, max: 2, wind: 21 });
});

test('dayWeather: unknown code -> 🌡️ and empty text; no day or no forecast -> null', () => {
  assert.deepEqual(dayWeather(forecast, '2026-12-05'), { icon: '🌡️', text: '', min: -11, max: 2, wind: 28 });
  assert.equal(dayWeather(forecast, '2027-06-15'), null);
  assert.equal(dayWeather(null, '2026-12-04'), null);
});
