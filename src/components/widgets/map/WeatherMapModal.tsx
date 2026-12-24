'use client';

import React from 'react';
import { useWeather } from '@/contexts';
import dynamic from 'next/dynamic';
import { X, Layers } from 'lucide-react';

// Dynamic import with SSR disabled for Leaflet
const DynamicWeatherMap = dynamic(() => import('./WeatherMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[600px] flex items-center justify-center bg-slate-900/80 rounded-2xl">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-3 border-cyan-400 border-t-transparent rounded-full animate-spin" />
        <span className="text-xs text-slate-400">Loading interactive satellite &amp; radar...</span>
      </div>
    </div>
  ),
});

export function WeatherMapModal() {
  const { activeMapModal, setActiveMapModal } = useWeather();

  if (!activeMapModal) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="radar-modal-title"
    >
      <div className="relative w-full max-w-6xl surface-popover border border-subtle rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="px-4 py-3 sm:px-6 sm:py-4 border-b border-subtle flex items-center justify-between gap-2 surface-header">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 flex-shrink-0">
              <Layers className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 id="radar-modal-title" className="font-bold text-sm sm:text-base text-primary truncate">Full-Screen Meteorological Radar</h3>
              <p className="text-[11px] sm:text-xs text-muted truncate">Live multi-spectral weather tracking</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveMapModal(false)}
            aria-label="Close fullscreen radar map"
            className="p-2 rounded-xl surface-pill text-secondary hover:text-primary transition-colors flex-shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-2.5 sm:p-4 flex-1 overflow-auto">
          <DynamicWeatherMap height="68vh" />
        </div>
      </div>
    </div>
  );
}
