'use client';

import React from 'react';
import { useWeather, useUnits } from '@/contexts';
import { convertPrecipValue } from '@/utils';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { CloudRain, CheckCircle2, Clock } from 'lucide-react';

export function MinutelyNowcast() {
  const { data } = useWeather();
  const { precipUnit } = useUnits();

  if (!data || !data.minutely || data.minutely.length === 0) return null;

  const minutely = data.minutely;
  const isRainingNow = minutely[0]?.precipitationIntensity > 0;
  const rainIndex = minutely.findIndex((m) => m.precipitationIntensity > 0);
  const stopIndex = minutely.findIndex((m, idx) => idx > 0 && m.precipitationIntensity === 0);

  let nowcastHeadline = 'No precipitation expected in the next 60 minutes';
  let badgeColor = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';

  if (isRainingNow) {
    if (stopIndex !== -1) {
      nowcastHeadline = `Rain expected to stop in ~${stopIndex} minutes`;
    } else {
      nowcastHeadline = 'Continuous precipitation for at least the next hour';
    }
    badgeColor = 'bg-sky-500/20 text-sky-300 border-sky-500/30';
  } else if (rainIndex !== -1) {
    nowcastHeadline = `Precipitation starting in ~${rainIndex} minutes`;
    badgeColor = 'bg-amber-500/20 text-amber-300 border-amber-500/30';
  }

  const unitLabel = precipUnit === 'inch' ? 'in/h' : 'mm/h';

  // Convert precipitation intensity into active precipUnit
  const chartData = minutely.map((m, index) => ({
    minute: index,
    label: index === 0 ? 'Now' : `+${index}m`,
    intensity: convertPrecipValue(m.precipitationIntensity, precipUnit),
    rawIntensityMm: m.precipitationIntensity,
    probability: m.precipitationProbability,
    type: m.precipitationType,
  }));

  const maxIntensity = Math.max(...chartData.map((m) => m.intensity), precipUnit === 'inch' ? 0.15 : 1);
  const yDomainMax = precipUnit === 'inch' ? Math.max(0.2, Math.ceil(maxIntensity * 10) / 10) : Math.max(3, Math.ceil(maxIntensity));

  return (
    <div className="glass-panel p-4 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 flex-shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-sm sm:text-base text-primary flex items-center flex-wrap gap-1.5 sm:gap-2">
              <span>60-Minute Precipitation Nowcast</span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded surface-pill text-secondary border border-subtle">
                Tomorrow.io
              </span>
            </h3>
            <p className="text-xs text-muted">Hyperlocal minute-by-minute radar tracking</p>
          </div>
        </div>

        <div className={`px-3 py-1.5 rounded-full border text-[11px] sm:text-xs font-semibold flex items-center gap-2 self-start sm:self-auto ${badgeColor}`}>
          {isRainingNow || rainIndex !== -1 ? (
            <CloudRain className="w-3.5 h-3.5 flex-shrink-0" />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
          )}
          <span>{nowcastHeadline}</span>
        </div>
      </div>

      {/* Recharts 60-min Bar Visualization */}
      <div className="h-40 w-full pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
            <XAxis
              dataKey="minute"
              stroke="#64748b"
              fontSize={10}
              tickLine={false}
              axisLine={false}
              ticks={[0, 15, 30, 45, 60]}
              tickFormatter={(val) => (val === 0 ? 'Now' : `${val}m`)}
            />
            <YAxis
              stroke="#64748b"
              fontSize={10}
              tickLine={false}
              axisLine={false}
              domain={[0, yDomainMax]}
              tickFormatter={(v) => `${v} ${precipUnit === 'inch' ? 'in' : 'mm'}`}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload || !payload.length) return null;
                const d = payload[0].payload;
                return (
                  <div className="surface-popover backdrop-blur-md border border-subtle p-2.5 rounded-xl text-xs text-primary shadow-xl space-y-1">
                    <p className="font-bold text-cyan-400">Minute {d.minute} ({d.label})</p>
                    <p className="text-secondary">
                      Intensity: <strong className="text-primary">{d.intensity} {unitLabel}</strong>
                    </p>
                    <p className="text-secondary">
                      Probability: <strong className="text-primary">{d.probability}%</strong>
                    </p>
                  </div>
                );
              }}
            />
            <Bar dataKey="intensity" radius={[2, 2, 0, 0]}>
              {chartData.map((entry, idx) => {
                let fill = '#38bdf8'; // light rain
                if (entry.rawIntensityMm > 2.5) fill = '#2563eb'; // heavy
                else if (entry.rawIntensityMm > 1) fill = '#0ea5e9'; // moderate
                else if (entry.rawIntensityMm === 0) fill = '#64748b'; // dry tick
                return <Cell key={`cell-${idx}`} fill={fill} opacity={entry.rawIntensityMm === 0 ? 0.25 : 0.9} />;
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[10px] sm:text-[11px] text-muted border-t border-subtle pt-2.5">
        <span>
          Intensity scale:{' '}
          {precipUnit === 'inch'
            ? 'Light (0.01–0.04 in/h) · Moderate (0.04–0.1 in/h) · Heavy (>0.1 in/h)'
            : 'Light (0.1–1 mm/h) · Moderate (1–2.5 mm/h) · Heavy (>2.5 mm/h)'}
        </span>
        <span className="font-mono flex-shrink-0">Updated continuously</span>
      </div>
    </div>
  );
}
