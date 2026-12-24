'use client';

import React, { useState } from 'react';
import { useWeather, useUnits } from '@/contexts';
import { formatTemperature, formatWeekday, formatSpeed } from '@/utils';
import { WeatherIcon } from '@/components/ui/WeatherIcon';
import { Calendar, ChevronDown, ChevronUp, Sun, Moon, Wind, Droplets } from 'lucide-react';

export function DailyForecastList() {
  const { data } = useWeather();
  const { tempUnit, speedUnit } = useUnits();
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  if (!data || !data.daily || data.daily.length === 0) return null;

  const daily = data.daily;

  // Calculate global min and max for temperature bar scales
  const allMins = daily.map((d) => d.temp_min);
  const allMaxs = daily.map((d) => d.temp_max);
  const globalMin = Math.min(...allMins);
  const globalMax = Math.max(...allMaxs);
  const tempRange = Math.max(globalMax - globalMin, 1);

  return (
    <div className="glass-panel p-4 sm:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex-shrink-0">
            <Calendar className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-sm sm:text-base text-primary">7-Day Extended Forecast</h3>
            <p className="text-xs text-muted">Daily outlook, min/max ranges &amp; conditions</p>
          </div>
        </div>
      </div>

      <div className="divide-y divide-slate-500/10">
        {daily.map((day, idx) => {
          const isExpanded = expandedIndex === idx;
          const leftPercent = Math.max(0, ((day.temp_min - globalMin) / tempRange) * 100);
          const barWidth = Math.max(10, ((day.temp_max - day.temp_min) / tempRange) * 100);

          return (
            <div key={day.dt} className="py-2.5 sm:py-3 first:pt-0 last:pb-0">
              <div
                onClick={() => setExpandedIndex(isExpanded ? null : idx)}
                className="flex items-center justify-between gap-2 sm:gap-3 px-1.5 py-2 sm:p-2 rounded-xl hover:bg-slate-500/10 cursor-pointer transition-colors"
              >
                {/* Day name & icon */}
                <div className="flex items-center gap-2 sm:gap-3 w-20 sm:w-40 flex-shrink-0 min-w-0">
                  <WeatherIcon code={day.icon} condition={day.condition} className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0" />
                  <div className="min-w-0">
                    <span className="font-bold text-xs sm:text-sm text-primary block truncate">
                      {idx === 0 ? 'Today' : formatWeekday(day.dt)}
                    </span>
                    <span className="text-[10px] sm:text-[11px] text-muted block capitalize truncate">
                      {day.condition}
                    </span>
                  </div>
                </div>

                {/* Rain probability badge */}
                <div className="w-11 sm:w-16 flex-shrink-0 text-center">
                  {day.pop > 0.15 ? (
                    <span className="text-[10px] sm:text-[11px] font-bold text-sky-400 bg-sky-500/10 border border-sky-500/20 px-1.5 sm:px-2 py-0.5 rounded-full inline-flex items-center gap-0.5 sm:gap-1">
                      <Droplets className="w-2.5 h-2.5 sm:w-3 sm:h-3 flex-shrink-0" />
                      {Math.round(day.pop * 100)}%
                    </span>
                  ) : (
                    <span className="text-[11px] text-muted">—</span>
                  )}
                </div>

                {/* Temperature Range Bar */}
                <div className="flex-1 min-w-0 flex items-center gap-1.5 sm:gap-2 max-w-xs sm:max-w-md">
                  <span className="text-[11px] sm:text-xs text-muted font-mono w-7 sm:w-10 text-right flex-shrink-0">
                    {formatTemperature(day.temp_min, tempUnit)}
                  </span>

                  <div className="flex-1 min-w-[24px] h-1.5 sm:h-2 surface-track rounded-full relative overflow-hidden">
                    <div
                      className="absolute top-0 bottom-0 rounded-full bg-gradient-to-r from-sky-400 via-amber-300 to-rose-400"
                      style={{
                        left: `${leftPercent}%`,
                        width: `${barWidth}%`,
                      }}
                    />
                  </div>

                  <span className="text-[11px] sm:text-xs font-bold text-primary font-mono w-7 sm:w-10 text-left flex-shrink-0">
                    {formatTemperature(day.temp_max, tempUnit)}
                  </span>
                </div>

                {/* Expand Indicator */}
                <div className="p-0.5 sm:p-1 text-muted flex-shrink-0">
                  {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </div>
              </div>

              {/* Collapsible Deep Daily Details */}
              {isExpanded && (
                <div className="mt-2 p-3 sm:p-4 rounded-xl surface-subcard border border-subtle text-xs text-secondary space-y-3">
                  <p className="text-primary font-medium leading-relaxed italic">
                    &quot;{day.summary}&quot;
                  </p>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 border-t border-subtle">
                    <div className="p-2 rounded-lg surface-pill">
                      <span className="text-[10px] text-muted block">Morning</span>
                      <strong className="text-primary text-sm">{formatTemperature(day.temp_morn, tempUnit)}</strong>
                    </div>
                    <div className="p-2 rounded-lg surface-pill">
                      <span className="text-[10px] text-muted block">Afternoon</span>
                      <strong className="text-primary text-sm">{formatTemperature(day.temp_day, tempUnit)}</strong>
                    </div>
                    <div className="p-2 rounded-lg surface-pill">
                      <span className="text-[10px] text-muted block">Evening</span>
                      <strong className="text-primary text-sm">{formatTemperature(day.temp_eve, tempUnit)}</strong>
                    </div>
                    <div className="p-2 rounded-lg surface-pill">
                      <span className="text-[10px] text-muted block">Overnight</span>
                      <strong className="text-primary text-sm">{formatTemperature(day.temp_night, tempUnit)}</strong>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-[11px] text-muted pt-1">
                    <span className="flex items-center gap-1.5">
                      <Wind className="w-3.5 h-3.5 text-teal-400" />
                      Wind: {formatSpeed(day.wind_speed, speedUnit)}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Sun className="w-3.5 h-3.5 text-amber-400" />
                      UV Index: {day.uvi}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Moon className="w-3.5 h-3.5 text-indigo-300" />
                      Humidity: {day.humidity}%
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
