'use client';

import React from 'react';
import { ThemeProvider, UnitsProvider, WeatherProvider, WidgetOrderProvider } from '@/contexts';
import { WeatherBackground } from './WeatherBackground';
import { Header } from './Header';
import { KeyboardShortcuts } from './KeyboardShortcuts';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <UnitsProvider>
        <WeatherProvider>
          <WidgetOrderProvider>
            <div className="relative min-h-screen flex flex-col selection:bg-cyan-500 selection:text-white">
              <WeatherBackground />
              <Header />
              <KeyboardShortcuts />
              <div className="flex-1 pb-20 sm:pb-16">{children}</div>

              {/* Minimal Footer */}
              <footer className="w-full border-t border-subtle py-5 sm:py-6 text-center text-[11px] sm:text-xs text-muted backdrop-blur-md surface-header">
                <div className="max-w-7xl mx-auto px-3 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-1.5 sm:gap-2">
                  <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5">
                    <span className="font-bold text-primary">Weatherly</span>
                    <span aria-hidden="true">•</span>
                    <span>Powered by OpenWeatherMap, Tomorrow.io &amp; Open-Meteo</span>
                  </div>
                  <div className="text-muted">
                    High-precision meteorological forecasting engine
                  </div>
                </div>
              </footer>
            </div>
          </WidgetOrderProvider>
        </WeatherProvider>
      </UnitsProvider>
    </ThemeProvider>
  );
}
