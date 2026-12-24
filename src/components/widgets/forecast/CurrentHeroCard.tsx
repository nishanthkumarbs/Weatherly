'use client';

import React, { useState, useEffect } from 'react';
import { useWeather, useUnits } from '@/contexts';
import {
  formatTemperature,
  formatTempDelta,
  formatSpeed,
  formatPressure,
  getWindCompass,
} from '@/utils';
import { WeatherIcon } from '@/components/ui/WeatherIcon';
import { MapPin, ArrowUp, ArrowDown, Droplets, Wind, Gauge, Compass, Bookmark } from 'lucide-react';

interface NormalComparison {
  tenYearAvg: number;
  diff: number;
  comparisonText: string;
}

export function CurrentHeroCard() {
  const { data, isCurrentLocationSaved, toggleSaveCurrentLocation } = useWeather();
  const { tempUnit, speedUnit, pressureUnit } = useUnits();
  const [normalComparison, setNormalComparison] = useState<NormalComparison | null>(null);

  const lat = data?.location.lat;
  const lon = data?.location.lon;
  const currentTemp = data?.current.temp;

  useEffect(() => {
    if (lat === undefined || lon === undefined || currentTemp === undefined) return;
    fetch(`/api/historical-normal?lat=${lat}&lon=${lon}&currentTemp=${currentTemp}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json && json.comparisonText) setNormalComparison(json);
      })
      .catch(() => {});
  }, [lat, lon, currentTemp]);

  if (!data) return null;

  const current = data.current;
  const isDay = current.timestamp >= current.sunrise && current.timestamp < current.sunset;
  const formattedDate = new Date(current.timestamp * 1000).toLocaleDateString([], {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
  const formattedTime = new Date(current.timestamp * 1000).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });

  const renderNormalLabel = (comp: NormalComparison): string => {
    if (Math.abs(comp.diff) < 0.5) return 'Right on the 10-year usual';
    const deltaFormatted = formatTempDelta(Math.abs(comp.diff), tempUnit).replace(/^\+/, '');
    return comp.diff > 0
      ? `${deltaFormatted} warmer than 10-yr usual`
      : `${deltaFormatted} cooler than 10-yr usual`;
  };

  return (
    <div className="glass-panel p-4 sm:p-6 lg:p-8 relative overflow-hidden group">
      {/* Background radial accent */}
      <div className="absolute -right-16 -top-16 w-72 h-72 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none group-hover:bg-cyan-500/15 transition-all duration-700" />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6">
        {/* Left: Location, Time & Big Temp */}
        <div className="space-y-3 sm:space-y-4 min-w-0">
          <div className="space-y-1">
            <div className="flex items-center flex-wrap gap-1.5 sm:gap-2 text-cyan-400 font-semibold text-sm">
              <MapPin className="w-4 h-4 flex-shrink-0" />
              <span className="break-words">{data.location.name}</span>
              {data.location.country && (
                <span className="text-muted font-normal">({data.location.country})</span>
              )}
              <button
                type="button"
                onClick={toggleSaveCurrentLocation}
                title={isCurrentLocationSaved ? 'Remove from watchlist' : 'Pin city to watchlist'}
                aria-label={isCurrentLocationSaved ? 'Remove from watchlist' : 'Pin city to watchlist'}
                className={`ml-0.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border transition-all ${
                  isCurrentLocationSaved
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                    : 'surface-pill text-muted border-subtle hover:text-cyan-400'
                }`}
              >
                <Bookmark className={`w-3 h-3 ${isCurrentLocationSaved ? 'fill-current' : ''}`} />
                <span>{isCurrentLocationSaved ? 'Pinned' : 'Pin'}</span>
              </button>
            </div>
            <p className="text-xs text-muted font-medium">
              {formattedDate} • Updated at {formattedTime}
            </p>
          </div>

          <div className="flex items-baseline flex-wrap gap-3 sm:gap-4">
            <h1 className="text-5xl sm:text-7xl lg:text-8xl font-black tracking-tighter text-primary drop-shadow-sm">
              {formatTemperature(current.temp, tempUnit)}
            </h1>

            <div className="space-y-1">
              <div className="flex items-center gap-1.5 sm:gap-2 text-xs font-semibold text-secondary">
                <span className="flex items-center text-rose-400">
                  <ArrowUp className="w-3.5 h-3.5" />
                  {formatTemperature(current.temp_max, tempUnit)}
                </span>
                <span className="text-muted">/</span>
                <span className="flex items-center text-sky-400">
                  <ArrowDown className="w-3.5 h-3.5" />
                  {formatTemperature(current.temp_min, tempUnit)}
                </span>
              </div>
              <p className="text-xs text-secondary font-medium">
                Feels like <strong className="text-primary">{formatTemperature(current.feels_like, tempUnit)}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-xs font-bold capitalize">
              {current.description}
            </span>
            {normalComparison && (
              <span
                className={`px-3 py-1 rounded-full border text-xs font-semibold flex items-center gap-1.5 ${
                  normalComparison.diff > 0
                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                    : normalComparison.diff < 0
                    ? 'bg-sky-500/20 text-sky-300 border-sky-500/30'
                    : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                }`}
                title={`10-Year historical average for this date: ${formatTemperature(normalComparison.tenYearAvg, tempUnit)}`}
              >
                <span>{renderNormalLabel(normalComparison)}</span>
              </span>
            )}
            <span className="text-xs text-muted">
              Dew point: {formatTemperature(current.dew_point, tempUnit)}
            </span>
          </div>
        </div>

        {/* Right: Weather Hero Icon & Key Quick Metrics */}
        <div className="flex flex-col sm:flex-row items-center md:items-end gap-4 sm:gap-6">
          <div className="flex flex-row sm:flex-col items-center justify-center gap-3 sm:gap-0 px-4 py-3 sm:p-4 w-full sm:w-auto rounded-2xl surface-pill border border-subtle backdrop-blur-sm shadow-inner">
            <WeatherIcon
              code={current.icon}
              condition={current.condition}
              isDay={isDay}
              className="w-14 h-14 sm:w-24 sm:h-24 drop-shadow-2xl"
            />
            <span className="text-sm font-bold text-primary sm:mt-1 capitalize">{current.condition}</span>
          </div>

          {/* Quick Metrics Capsule */}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 w-full sm:w-auto">
            <div className="p-2.5 sm:p-3 rounded-xl surface-pill border border-subtle space-y-0.5 min-w-0">
              <div className="flex items-center gap-1.5 text-muted text-xs font-medium">
                <Droplets className="w-3.5 h-3.5 text-cyan-400" />
                <span>Humidity</span>
              </div>
              <p className="text-sm font-bold text-primary">{current.humidity}%</p>
            </div>

            <div className="p-2.5 sm:p-3 rounded-xl surface-pill border border-subtle space-y-0.5 min-w-0">
              <div className="flex items-center gap-1.5 text-muted text-xs font-medium">
                <Wind className="w-3.5 h-3.5 text-teal-400" />
                <span>Wind</span>
              </div>
              <p className="text-sm font-bold text-primary flex items-center flex-wrap gap-1">
                <span>{formatSpeed(current.wind_speed, speedUnit)}</span>
                <span className="text-[11px] text-teal-300 font-mono">
                  {getWindCompass(current.wind_deg)}
                </span>
              </p>
            </div>

            <div className="p-2.5 sm:p-3 rounded-xl surface-pill border border-subtle space-y-0.5 min-w-0">
              <div className="flex items-center gap-1.5 text-muted text-xs font-medium">
                <Gauge className="w-3.5 h-3.5 text-purple-400" />
                <span>Pressure</span>
              </div>
              <p className="text-sm font-bold text-primary">{formatPressure(current.pressure, pressureUnit)}</p>
            </div>

            <div className="p-2.5 sm:p-3 rounded-xl surface-pill border border-subtle space-y-0.5 min-w-0">
              <div className="flex items-center gap-1.5 text-muted text-xs font-medium">
                <Compass className="w-3.5 h-3.5 text-amber-400" />
                <span>UV Index</span>
              </div>
              <p className="text-sm font-bold text-primary">{current.uvi} / 11</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
