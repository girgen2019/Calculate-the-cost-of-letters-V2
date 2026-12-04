/** @format */
import { WEATHER_CODES } from '../config.js?v=20261204j';

export function weatherFor(forecast, date) {
  const i = forecast ? forecast.time.indexOf(date) : -1;
  if (i < 0) return '';
  const [icon, text] = WEATHER_CODES[forecast.weather_code[i]] || ['🌡️', ''];
  const min = Math.round(forecast.temperature_2m_min[i]);
  const max = Math.round(forecast.temperature_2m_max[i]);
  const wind = Math.round(forecast.wind_speed_10m_max[i]);
  return `${icon} ${text}, ${min}…${max}°C, wind ${wind} km/h`;
}
