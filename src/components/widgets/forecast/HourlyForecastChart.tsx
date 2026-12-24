'use client';

import React, { useState, useEffect } from 'react';
import { useWeather, useUnits } from '@/contexts';
import {
  formatTemperature,
  formatTempNumber,
  formatTempDeltaNumber,
  getTempUnitSymbol,
  formatSpeed,
  formatHour,
} from '@/utils';
import { WeatherIcon } from '@/components/ui/WeatherIcon';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { Clock, TrendingUp, LayoutGrid, GitCompare, ShieldCheck } from 'lucide-react';

interface EnsemblePoint {
  time: string;
  isoTime: string;
  ecmwf: number;
  gfs: number;
  icon: number;
  min: number;
  max: number;
  spread: number;
  avg: number;
  confidence: string;
}

interface MultiModelData {
  hours: EnsemblePoint[];
  days: EnsemblePoint[];
  models: string[];
  overallConfidence: string;
  avgSpread: number;
}

export function HourlyForecastChart() {
  const { data } = useWeather();
  const { tempUnit, speedUnit } = useUnits();
  const [viewMode, setViewMode] = useState<'chart' | 'models' | 'cards'>('chart');
  const [modelHorizon, setModelHorizon] = useState<'hourly' | 'weekly'>('hourly');
  const [multiModelData, setMultiModelData] = useState<MultiModelData | null>(null);

  const lat = data?.location.lat;
  const lon = data?.location.lon;

  useEffect(() => {
    if (lat === undefined || lon === undefined) return;
    fetch(`/api/multi-model?lat=${lat}&lon=${lon}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json && Array.isArray(json.hours)) setMultiModelData(json);
      })
      .catch((err) => console.warn('Could not load multi-model data:', err));
  }, [lat, lon]);

  if (!data || !data.hourly || data.hourly.length === 0) return null;

  const hourly = data.hourly.slice(0, 48);

  const chartData = hourly.map((h) => ({
    time: formatHour(h.dt),
    temp: formatTempNumber(h.temp, tempUnit),
    feelsLike: formatTempNumber(h.feels_like, tempUnit),
    pop: Math.round(h.pop * 100),
    wind: h.wind_speed,
    condition: h.condition,
    description: h.description,
    rawTemp: h.temp,
    dt: h.dt,
  }));

  const rawEnsemblePoints =
    modelHorizon === 'weekly' && multiModelData?.days?.length
      ? multiModelData.days
      : multiModelData?.hours || [];

  const modelChartData = rawEnsemblePoints.map((pt) => {
    const minVal = formatTempNumber(pt.min, tempUnit);
    const maxVal = formatTempNumber(pt.max, tempUnit);
    return {
      time: pt.time,
      ecmwf: formatTempNumber(pt.ecmwf, tempUnit),
      gfs: formatTempNumber(pt.gfs, tempUnit),
      icon: formatTempNumber(pt.icon, tempUnit),
      min: minVal,
      max: maxVal,
      range: [minVal, maxVal] as [number, number],
      spread: formatTempDeltaNumber(pt.spread, tempUnit),
      confidence: pt.confidence,
    };
  });

  const unitSymbol = getTempUnitSymbol(tempUnit);
  const avgSpreadConverted = formatTempDeltaNumber(multiModelData?.avgSpread ?? 1.2, tempUnit);

  const temps = chartData.map((d) => d.temp);
  const minTemp = Math.floor(Math.min(...temps) - 2);
  const maxTemp = Math.ceil(Math.max(...temps) + 2);

  return (
    <div className="glass-panel p-4 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 flex-shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-sm sm:text-base text-primary">
                {viewMode === 'models' && modelHorizon === 'weekly' ? '7-Day Model Ensemble' : '48-Hour Outlook'}
              </h3>
              {viewMode === 'models' && multiModelData && (
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-cyan-400" />
                  {multiModelData.overallConfidence}
                </span>
              )}
            </div>
            <p className="text-xs text-muted">
              {viewMode === 'models'
                ? 'Shaded min–max spread envelope across ECMWF, GFS & ICON'
                : 'High-resolution temperature & precipitation trend curve'}
            </p>
          </div>
        </div>

        {/* View Toggle */}
        <div className="grid grid-cols-3 sm:flex items-center surface-subcard p-1 rounded-xl border border-subtle w-full sm:w-auto gap-1" role="group" aria-label="Hourly forecast view mode">
          <button
            type="button"
            onClick={() => setViewMode('chart')}
            aria-pressed={viewMode === 'chart'}
            className={`flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 sm:py-1 text-[11px] sm:text-xs font-semibold rounded-lg transition-all ${
              viewMode === 'chart'
                ? 'bg-blue-500 text-white shadow-md'
                : 'text-muted hover:text-primary'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5 flex-shrink-0" />
            <span>Trend</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('models')}
            aria-pressed={viewMode === 'models'}
            className={`flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 sm:py-1 text-[11px] sm:text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
              viewMode === 'models'
                ? 'bg-cyan-500 text-white shadow-md'
                : 'text-muted hover:text-primary'
            }`}
          >
            <GitCompare className="w-3.5 h-3.5 flex-shrink-0" />
            <span>Models</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('cards')}
            aria-pressed={viewMode === 'cards'}
            className={`flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 sm:py-1 text-[11px] sm:text-xs font-semibold rounded-lg transition-all ${
              viewMode === 'cards'
                ? 'bg-blue-500 text-white shadow-md'
                : 'text-muted hover:text-primary'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5 flex-shrink-0" />
            <span>Cards</span>
          </button>
        </div>
      </div>

      {viewMode === 'chart' && (
        <div className="h-64 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 15, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="tempGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
              <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} interval={3} />
              <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} domain={[minTemp, maxTemp]} />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload || !payload.length) return null;
                  const item = payload[0].payload;
                  return (
                    <div className="surface-popover backdrop-blur-md border border-subtle p-3 rounded-xl shadow-2xl text-xs space-y-1.5">
                      <p className="font-bold text-cyan-400">{item.time}</p>
                      <p className="text-primary font-semibold flex items-center justify-between gap-4">
                        <span>Temperature:</span>
                        <span className="text-cyan-400">{formatTemperature(item.rawTemp, tempUnit)}</span>
                      </p>
                      <p className="text-secondary flex items-center justify-between gap-4">
                        <span>Precip Probability:</span>
                        <span className="text-indigo-400 font-bold">{item.pop}%</span>
                      </p>
                      <p className="text-secondary capitalize flex items-center justify-between gap-4">
                        <span>Conditions:</span>
                        <span>{item.description}</span>
                      </p>
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="temp"
                stroke="#38bdf8"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#tempGradient)"
                name="Temperature"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Multi-Model Comparison View with Shaded Confidence Band */}
      {viewMode === 'models' && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-[11px] text-muted">
              Shaded band shows min–max ensemble spread across models
            </span>
            <div className="grid grid-cols-2 sm:flex items-center surface-subcard p-0.5 rounded-lg border border-subtle text-[11px] w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setModelHorizon('hourly')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                  modelHorizon === 'hourly' ? 'bg-cyan-500 text-white shadow-sm' : 'text-muted hover:text-primary'
                }`}
              >
                48h Hourly
              </button>
              <button
                type="button"
                onClick={() => setModelHorizon('weekly')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                  modelHorizon === 'weekly' ? 'bg-cyan-500 text-white shadow-sm' : 'text-muted hover:text-primary'
                }`}
              >
                7-Day Daily High
              </button>
            </div>
          </div>

          <div className="h-64 w-full pt-1">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={modelChartData} margin={{ top: 15, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="spreadBandGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0.12} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                <XAxis
                  dataKey="time"
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  interval={modelHorizon === 'weekly' ? 0 : 3}
                />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div className="surface-popover backdrop-blur-md border border-subtle p-3 rounded-xl shadow-2xl text-xs space-y-1.5 min-w-[180px] sm:min-w-[220px] max-w-[85vw]">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-bold text-cyan-400">{d.time}</p>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300">
                            {d.confidence} confidence
                          </span>
                        </div>
                        <div className="space-y-1 pt-1">
                          <div className="flex items-center justify-between">
                            <span className="text-sky-400">ECMWF (European):</span>
                            <strong className="text-primary">{d.ecmwf}{unitSymbol}</strong>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-amber-400">GFS (US / NOAA):</span>
                            <strong className="text-primary">{d.gfs}{unitSymbol}</strong>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-purple-400">ICON (German DWD):</span>
                            <strong className="text-primary">{d.icon}{unitSymbol}</strong>
                          </div>
                          <div className="border-t border-subtle pt-1 flex items-center justify-between text-muted">
                            <span>Range (Spread):</span>
                            <strong className="text-secondary">
                              {d.min}–{d.max}{unitSymbol} (±{d.spread}{unitSymbol})
                            </strong>
                          </div>
                        </div>
                      </div>
                    );
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }}
                  iconType="circle"
                  iconSize={8}
                />
                <Area
                  type="monotone"
                  dataKey="range"
                  name="Confidence Band (Min–Max)"
                  stroke="none"
                  fill="url(#spreadBandGradient)"
                  fillOpacity={1}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="ecmwf"
                  name="ECMWF (European)"
                  stroke="#38bdf8"
                  strokeWidth={2}
                  dot={modelHorizon === 'weekly'}
                />
                <Line
                  type="monotone"
                  dataKey="gfs"
                  name="GFS (NOAA / US)"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  dot={modelHorizon === 'weekly'}
                />
                <Line
                  type="monotone"
                  dataKey="icon"
                  name="ICON (German)"
                  stroke="#c084fc"
                  strokeWidth={2}
                  dot={modelHorizon === 'weekly'}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="p-3 rounded-xl surface-subcard border border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-muted">
            <span>
              <strong className="text-primary">Confidence Analysis:</strong> Shaded envelope highlights agreement between ECMWF, GFS, and ICON models.
            </span>
            <span className="font-mono text-cyan-400">
              Avg spread: ±{avgSpreadConverted}{unitSymbol}
            </span>
          </div>
        </div>
      )}

      {viewMode === 'cards' && (
        <div className="flex gap-3 overflow-x-auto pb-3 pt-1 custom-scrollbar">
          {hourly.map((h, i) => {
            const isDay = new Date(h.dt * 1000).getHours() >= 6 && new Date(h.dt * 1000).getHours() <= 18;
            return (
              <div
                key={h.dt}
                className="flex-shrink-0 flex flex-col items-center justify-between p-3.5 rounded-2xl surface-pill border border-subtle hover:border-cyan-500/40 transition-all w-24 text-center space-y-2"
              >
                <span className="text-xs text-muted font-medium">{i === 0 ? 'Now' : formatHour(h.dt)}</span>
                <WeatherIcon code={h.icon} condition={h.condition} isDay={isDay} className="w-8 h-8" />
                <div>
                  <p className="text-sm font-bold text-primary">{formatTemperature(h.temp, tempUnit)}</p>
                  {h.pop > 0.1 && (
                    <span className="text-[10px] font-bold text-sky-400 bg-sky-500/10 px-1.5 py-0.2 rounded-full mt-0.5 inline-block">
                      {Math.round(h.pop * 100)}%
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-muted font-mono">{formatSpeed(h.wind_speed, speedUnit)}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
