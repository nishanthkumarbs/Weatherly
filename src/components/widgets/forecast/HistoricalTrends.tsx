'use client';

import React from 'react';
import { useWeather, useUnits } from '@/contexts';
import { formatTemperature, formatTempDelta, formatPrecipitation } from '@/utils';
import { History, TrendingUp, TrendingDown, Award, Droplets } from 'lucide-react';

export function HistoricalTrends() {
  const { data } = useWeather();
  const { tempUnit, precipUnit } = useUnits();

  if (!data || !data.historical) return null;

  const h = data.historical;
  const isWarmer = h.tempDiff > 0;
  const isColder = h.tempDiff < 0;

  const formattedDelta = formatTempDelta(h.tempDiff, tempUnit);
  const absDeltaFormatted = formatTempDelta(Math.abs(h.tempDiff), tempUnit).replace(/^\+/, '');
  const formattedPrecipDelta = formatPrecipitation(Math.abs(h.precipDiff), precipUnit);

  const dynamicSummary =
    Math.abs(h.tempDiff) < 0.4
      ? 'Temperatures are directly aligned with the climate normal for this date.'
      : isWarmer
      ? `Today is ${absDeltaFormatted} warmer than the ${h.baselinePeriod.toLowerCase()} for this date.`
      : `Today is ${absDeltaFormatted} cooler than the ${h.baselinePeriod.toLowerCase()} for this date.`;

  return (
    <div className="glass-panel p-4 sm:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 rounded-xl bg-orange-500/10 text-orange-400 border border-orange-500/20 flex-shrink-0">
            <History className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-sm sm:text-base text-primary">Historical Climate Comparison</h3>
            <p className="text-xs text-muted">Comparing current telemetry to {h.baselinePeriod}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
        {/* Temperature Delta Card */}
        <div className="p-3.5 sm:p-4 rounded-2xl surface-subcard border border-subtle space-y-2">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Temperature Anomaly</span>
            {isWarmer ? (
              <TrendingUp className="w-4 h-4 text-rose-400" />
            ) : isColder ? (
              <TrendingDown className="w-4 h-4 text-sky-400" />
            ) : null}
          </div>

          <div className="flex items-baseline flex-wrap gap-2">
            <span className={`text-2xl sm:text-3xl font-black ${isWarmer ? 'text-rose-400' : isColder ? 'text-sky-400' : 'text-primary'}`}>
              {formattedDelta}
            </span>
            <span className="text-xs text-muted">vs Normal</span>
          </div>

          <p className="text-xs text-secondary">
            Current: <strong className="text-primary">{formatTemperature(h.currentTemp, tempUnit)}</strong> · Normal:{' '}
            <strong className="text-primary">{formatTemperature(h.normalTemp, tempUnit)}</strong>
          </p>
        </div>

        {/* Precipitation Anomaly */}
        <div className="p-3.5 sm:p-4 rounded-2xl surface-subcard border border-subtle space-y-2">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Precipitation Delta</span>
            <Droplets className="w-4 h-4 text-cyan-400" />
          </div>

          <div className="flex items-baseline flex-wrap gap-2">
            <span className="text-2xl sm:text-3xl font-black text-cyan-400">
              {formatPrecipitation(h.currentPrecip, precipUnit)}
            </span>
            <span className="text-xs text-muted">vs {formatPrecipitation(h.normalPrecip, precipUnit)} avg</span>
          </div>

          <p className="text-xs text-secondary">
            {h.precipDiff >= 0 ? `${formattedPrecipDelta} above average` : `${formattedPrecipDelta} below average`}
          </p>
        </div>

        {/* Historical Records for Date */}
        <div className="p-3.5 sm:p-4 rounded-2xl surface-subcard border border-subtle space-y-2">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Date Climate Extremes</span>
            <Award className="w-4 h-4 text-amber-400" />
          </div>

          <div className="flex items-center justify-between text-xs pt-1">
            <div>
              <span className="text-[10px] text-muted block">Record High</span>
              <strong className="text-rose-300 text-sm">{formatTemperature(h.recordHigh, tempUnit)}</strong>
            </div>
            <div>
              <span className="text-[10px] text-muted block">Record Low</span>
              <strong className="text-sky-300 text-sm">{formatTemperature(h.recordLow, tempUnit)}</strong>
            </div>
          </div>

          <p className="text-[11px] text-muted pt-0.5">Based on historical climate archive stations</p>
        </div>
      </div>

      <p className="text-xs text-secondary italic surface-pill p-3 rounded-xl border border-subtle">
        &quot;{dynamicSummary}&quot;
      </p>
    </div>
  );
}
