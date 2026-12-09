/** @format */
import { WEATHER_CODES } from '../config.js?v=20261204j';

const round = (n) => Math.round(n) || 0;

export function dayWeather(forecast, date) {
  const i = forecast ? forecast.time.indexOf(date) : -1;
  if (i < 0) return null;
  const [icon, text] = WEATHER_CODES[forecast.weather_code[i]] || ['🌡️', ''];
  return {
    icon,
    text,
    min: round(forecast.temperature_2m_min[i]),
    max: round(forecast.temperature_2m_max[i]),
    wind: round(forecast.wind_speed_10m_max[i]),
  };
}

export function weatherFor(forecast, date) {
  const day = dayWeather(forecast, date);
  if (!day) return '';
  return `${day.icon} ${day.text}, ${day.min}…${day.max}°C, wind ${day.wind} km/h`;
}
