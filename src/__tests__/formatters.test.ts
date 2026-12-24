import { describe, it, expect } from 'vitest';
import {
  formatTemperature,
  formatTempNumber,
  formatTempDelta,
  formatTempDeltaNumber,
  convertPrecipValue,
  formatSpeed,
  formatPrecipitation,
  formatPressure,
  getWindCompass,
  getUviRisk,
  getMoonPhaseName,
} from '@/utils/formatters';

describe('formatters', () => {
  it('formats absolute temperatures in Celsius and Fahrenheit', () => {
    expect(formatTemperature(0, 'celsius')).toBe('0°C');
    expect(formatTemperature(0, 'fahrenheit')).toBe('32°F');
    expect(formatTemperature(25, 'fahrenheit')).toBe('77°F');
    expect(formatTempNumber(20.4, 'celsius')).toBe(20.4);
    expect(formatTempNumber(20, 'fahrenheit')).toBe(68);
  });

  it('scales temperature deltas without +32 offset', () => {
    expect(formatTempDeltaNumber(5, 'celsius')).toBe(5);
    expect(formatTempDeltaNumber(5, 'fahrenheit')).toBe(9);
    expect(formatTempDelta(5, 'fahrenheit')).toBe('+9°F');
    expect(formatTempDelta(-2, 'celsius')).toBe('-2°C');
    expect(formatTempDelta(-2, 'fahrenheit')).toBe('-3.6°F');
  });

  it('converts wind speeds, precipitation, and pressure', () => {
    expect(formatSpeed(10, 'kmh')).toBe('36 km/h');
    expect(formatSpeed(10, 'mph')).toBe('22 mph');
    expect(formatSpeed(4.5, 'ms')).toBe('4.5 m/s');

    expect(convertPrecipValue(25.4, 'inch')).toBe(1);
    expect(convertPrecipValue(2.5, 'mm')).toBe(2.5);
    expect(formatPrecipitation(25.4, 'inch')).toBe('1.00 in');
    expect(formatPrecipitation(3.2, 'mm')).toBe('3.2 mm');

    expect(formatPressure(1013.2, 'hPa')).toBe('1013 hPa');
    expect(formatPressure(1013, 'inHg')).toBe('29.91 inHg');
  });

  it('computes wind compass, UVI risk, and moon phases', () => {
    expect(getWindCompass(0)).toBe('N');
    expect(getWindCompass(90)).toBe('E');
    expect(getWindCompass(225)).toBe('SW');

    expect(getUviRisk(1).label).toBe('Low');
    expect(getUviRisk(4).label).toBe('Moderate');
    expect(getUviRisk(7).label).toBe('High');
    expect(getUviRisk(9).label).toBe('Very High');
    expect(getUviRisk(11).label).toBe('Extreme');

    expect(getMoonPhaseName(0)).toBe('New Moon');
    expect(getMoonPhaseName(0.25)).toBe('First Quarter');
    expect(getMoonPhaseName(0.5)).toBe('Full Moon');
    expect(getMoonPhaseName(0.75)).toBe('Last Quarter');
  });
});
