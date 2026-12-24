'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useWeather, useUnits, useTheme } from '@/contexts';
import { usePwaInstall } from '@/hooks';
import {
  Search,
  MapPin,
  Compass,
  RotateCw,
  Sun,
  Moon,
  Layers,
  Settings2,
  AlertCircle,
  X,
  Download,
  Wifi,
  WifiOff,
} from 'lucide-react';

export function Header() {
  const {
    data,
    refreshing,
    refreshWeather,
    searchQuery,
    setSearchQuery,
    searchResults,
    searching,
    setLocation,
    detectUserLocation,
    setActiveMapModal,
    isOffline,
    cachedTime,
  } = useWeather();

  const { canInstall, promptInstall } = usePwaInstall();

  const {
    tempUnit,
    setTempUnit,
    speedUnit,
    setSpeedUnit,
    precipUnit,
    setPrecipUnit,
    pressureUnit,
    setPressureUnit,
  } = useUnits();

  const { theme, toggleTheme, dynamicBg, toggleDynamicBg } = useTheme();

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    Promise.resolve().then(() => {
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        setPushEnabled(true);
      }
    });
  }, []);

  const handlePushToggle = async () => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !('Notification' in window)) {
      alert('Push notifications are not supported in this browser.');
      return;
    }

    if (pushEnabled) {
      setPushEnabled(false);
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        alert('Notification permission was denied.');
        return;
      }

      const reg = await navigator.serviceWorker.ready;
      const keyRes = await fetch('/api/push/subscribe');
      const { publicKey } = await keyRes.json();

      const padding = '='.repeat((4 - (publicKey.length % 4)) % 4);
      const base64 = (publicKey + padding).replace(/-/g, '+').replace(/_/g, '/');
      const rawData = window.atob(base64);
      const outputArray = new Uint8Array(rawData.length);
      for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
      }

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: outputArray,
      });

      await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subscription: sub,
          lat: data?.location.lat,
          lon: data?.location.lon,
          cityName: data?.location.name,
        }),
      });

      setPushEnabled(true);
      alert('Subscribed to severe weather push notifications!');
    } catch (err) {
      console.warn('Push subscription failed:', err);
      alert('Could not enable push notifications.');
    }
  };

  const handleTestPush = async () => {
    try {
      const res = await fetch('/api/push/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Severe Alert Test',
          message: `Testing NWS emergency alert push notification for ${data?.location.name || 'your area'}.`,
        }),
      });
      const json = await res.json();
      if (json.success) {
        alert('Test notification sent!');
      } else {
        alert(json.message || 'Failed to send test push.');
      }
    } catch {
      alert('Failed to trigger test push.');
    }
  };

  // Close search dropdown and settings popover on outside click or Escape key
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
        setSettingsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-xl surface-header border-b border-subtle transition-colors">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 sm:py-0 sm:h-16 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-4">
        {/* Brand Logo */}
        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-gradient-to-tr from-cyan-500 via-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 text-white font-black text-base sm:text-xl">
            W
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-sm sm:text-lg tracking-tight text-primary">
                Weatherly
              </span>
              <span className="text-[9px] sm:text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                PRO
              </span>
            </div>
            <p className="hidden sm:block text-[11px] text-muted font-medium">Hyperlocal Precision</p>
          </div>
        </div>

        {/* Search Bar & Geolocation Autocomplete */}
        <div ref={searchRef} className="relative order-3 sm:order-none basis-full sm:basis-auto sm:flex-1 sm:max-w-lg min-w-0">
          <div className="relative flex items-center">
            <Search className="absolute left-3 sm:left-3.5 w-4 h-4 text-muted pointer-events-none" />
            <input
              type="text"
              id="city-search-input"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setDropdownOpen(true);
              }}
              onFocus={() => setDropdownOpen(true)}
              placeholder="Search city, postal code, or airport... (/)"
              aria-label="Search city, postal code, or airport"
              className="w-full pl-9 sm:pl-10 pr-16 sm:pr-20 py-1.5 sm:py-2 text-xs sm:text-sm rounded-full surface-input border placeholder:text-slate-400 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50 transition-all shadow-inner"
            />

            <div className="absolute right-1.5 flex items-center gap-1">
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="p-1 rounded-full text-muted hover:text-primary surface-pill transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                id="geolocation-btn"
                onClick={detectUserLocation}
                title="Use current GPS location"
                aria-label="Use current GPS location"
                className="p-1.5 rounded-full text-cyan-400 hover:bg-cyan-500/20 transition-all"
              >
                <Compass className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Autocomplete dropdown */}
          {dropdownOpen && (searchResults.length > 0 || searching) && (
            <div className="absolute left-0 right-0 mt-2 py-2 surface-popover backdrop-blur-2xl border border-subtle rounded-2xl shadow-2xl z-50 overflow-hidden divide-y divide-slate-500/10">
              {searching && (
                <div className="px-4 py-3 text-xs text-muted flex items-center gap-2">
                  <div className="w-3 h-3 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
                  Searching global locations...
                </div>
              )}
              {searchResults.map((loc, i) => (
                <button
                  key={`${loc.lat}-${loc.lon}-${i}`}
                  type="button"
                  onClick={() => {
                    setLocation(loc.lat, loc.lon, `${loc.name}${loc.country ? `, ${loc.country}` : ''}`);
                    setDropdownOpen(false);
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm text-secondary hover:bg-cyan-500/15 hover:text-cyan-400 flex items-center justify-between transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <MapPin className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                    <div>
                      <span className="font-semibold text-primary">{loc.name}</span>
                      {loc.state && <span className="text-xs text-muted ml-1.5">{loc.state}</span>}
                      {loc.country && <span className="text-xs text-muted ml-1.5 font-medium">({loc.country})</span>}
                    </div>
                  </div>
                  <span className="text-[11px] text-muted font-mono">
                    {loc.lat.toFixed(1)}°, {loc.lon.toFixed(1)}°
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Action Tools */}
        <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
          {/* Online / Offline Sync Status Pill */}
          {data && (
            <div
              title={
                isOffline
                  ? `Offline mode — cached at ${cachedTime || 'recently'}`
                  : `Synced at ${new Date(data.fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
              }
              className={`hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-semibold border ${
                isOffline
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                  : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
              }`}
            >
              {isOffline ? <WifiOff className="w-3 h-3" /> : <Wifi className="w-3 h-3" />}
              <span>
                {isOffline
                  ? `Cached ${cachedTime || ''}`
                  : `Synced ${new Date(data.fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
              </span>
            </div>
          )}

          {/* PWA Install App Button */}
          {canInstall && (
            <button
              type="button"
              id="pwa-install-btn"
              onClick={() => void promptInstall()}
              title="Install Weatherly app"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-indigo-500/20 text-indigo-300 border border-indigo-500/35 hover:bg-indigo-500/30 transition-all shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Install App</span>
            </button>
          )}

          {/* Radar Map Launcher */}
          <button
            type="button"
            id="open-radar-map-btn"
            onClick={() => setActiveMapModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/25 transition-all shadow-sm"
          >
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden md:inline">Radar Map</span>
          </button>

          {/* Unit Toggle °C / °F */}
          <button
            type="button"
            id="unit-toggle-btn"
            onClick={() => setTempUnit(tempUnit === 'celsius' ? 'fahrenheit' : 'celsius')}
            title={`Switch to ${tempUnit === 'celsius' ? 'Fahrenheit (°F)' : 'Celsius (°C)'}`}
            className="px-2.5 py-1.5 text-xs font-bold rounded-xl surface-pill text-primary border border-subtle hover:border-cyan-500/40 transition-all font-mono"
          >
            {tempUnit === 'celsius' ? '°C' : '°F'}
          </button>

          {/* Refresh Action */}
          <button
            type="button"
            id="refresh-weather-btn"
            onClick={() => refreshWeather()}
            disabled={refreshing}
            title="Refresh forecast data"
            aria-label="Refresh forecast data"
            className="p-2 rounded-xl surface-pill text-secondary hover:text-primary border border-subtle transition-all"
          >
            <RotateCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-cyan-400' : ''}`} />
          </button>

          {/* Settings / Units & Theme Popover */}
          <div ref={settingsRef} className="relative">
            <button
              type="button"
              id="settings-menu-btn"
              onClick={() => setSettingsOpen(!settingsOpen)}
              title="Dashboard Settings & Units"
              aria-label="Dashboard Settings and Units"
              aria-expanded={settingsOpen}
              aria-haspopup="dialog"
              className={`p-2 rounded-xl border transition-all ${
                settingsOpen
                  ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-400'
                  : 'surface-pill text-secondary hover:text-primary border-subtle'
              }`}
            >
              <Settings2 className="w-4 h-4" />
            </button>

            {settingsOpen && (
              <div className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-1.5rem)] max-h-[80vh] overflow-y-auto custom-scrollbar p-4 surface-popover backdrop-blur-2xl border border-subtle rounded-2xl shadow-2xl z-50 space-y-3.5">
                <div className="flex items-center justify-between pb-2 border-b border-subtle">
                  <span className="text-xs font-bold text-primary uppercase tracking-wider">Preferences</span>
                  {data?.isDemoMode && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      Demo Mode
                    </span>
                  )}
                </div>

                {/* Temperature Unit */}
                <div className="space-y-1.5">
                  <label className="text-xs text-muted font-medium">Temperature</label>
                  <div className="grid grid-cols-2 gap-1.5 surface-subcard p-1 rounded-xl border border-subtle">
                    <button
                      type="button"
                      onClick={() => setTempUnit('celsius')}
                      className={`py-1 text-xs rounded-lg font-semibold transition-all ${
                        tempUnit === 'celsius' ? 'bg-cyan-500 text-white shadow' : 'text-muted hover:text-primary'
                      }`}
                    >
                      Celsius (°C)
                    </button>
                    <button
                      type="button"
                      onClick={() => setTempUnit('fahrenheit')}
                      className={`py-1 text-xs rounded-lg font-semibold transition-all ${
                        tempUnit === 'fahrenheit' ? 'bg-cyan-500 text-white shadow' : 'text-muted hover:text-primary'
                      }`}
                    >
                      Fahrenheit (°F)
                    </button>
                  </div>
                </div>

                {/* Wind Speed Units */}
                <div className="space-y-1.5">
                  <label className="text-xs text-muted font-medium">Wind Speed</label>
                  <div className="grid grid-cols-3 gap-1 surface-subcard p-1 rounded-xl border border-subtle">
                    {(['kmh', 'mph', 'ms'] as const).map((unit) => (
                      <button
                        key={unit}
                        type="button"
                        onClick={() => setSpeedUnit(unit)}
                        className={`py-1 text-[11px] font-semibold rounded-lg transition-all ${
                          speedUnit === unit ? 'bg-cyan-500 text-white' : 'text-muted hover:text-primary'
                        }`}
                      >
                        {unit}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Precipitation Units */}
                <div className="space-y-1.5">
                  <label className="text-xs text-muted font-medium">Precipitation</label>
                  <div className="grid grid-cols-2 gap-1.5 surface-subcard p-1 rounded-xl border border-subtle">
                    <button
                      type="button"
                      onClick={() => setPrecipUnit('mm')}
                      className={`py-1 text-xs rounded-lg font-semibold transition-all ${
                        precipUnit === 'mm' ? 'bg-cyan-500 text-white' : 'text-muted hover:text-primary'
                      }`}
                    >
                      Millimeters (mm)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrecipUnit('inch')}
                      className={`py-1 text-xs rounded-lg font-semibold transition-all ${
                        precipUnit === 'inch' ? 'bg-cyan-500 text-white' : 'text-muted hover:text-primary'
                      }`}
                    >
                      Inches (in)
                    </button>
                  </div>
                </div>

                {/* Pressure Units */}
                <div className="space-y-1.5">
                  <label className="text-xs text-muted font-medium">Pressure</label>
                  <div className="grid grid-cols-2 gap-1.5 surface-subcard p-1 rounded-xl border border-subtle">
                    <button
                      type="button"
                      onClick={() => setPressureUnit('hPa')}
                      className={`py-1 text-xs rounded-lg font-semibold transition-all ${
                        pressureUnit === 'hPa' ? 'bg-cyan-500 text-white' : 'text-muted hover:text-primary'
                      }`}
                    >
                      hPa / mbar
                    </button>
                    <button
                      type="button"
                      onClick={() => setPressureUnit('inHg')}
                      className={`py-1 text-xs rounded-lg font-semibold transition-all ${
                        pressureUnit === 'inHg' ? 'bg-cyan-500 text-white' : 'text-muted hover:text-primary'
                      }`}
                    >
                      inHg
                    </button>
                  </div>
                </div>

                {/* Visuals: Theme & Atmosphere */}
                <div className="pt-2 border-t border-subtle space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-secondary">Theme</span>
                    <button
                      type="button"
                      onClick={toggleTheme}
                      className="px-2.5 py-1.5 rounded-lg surface-pill border border-subtle text-primary transition-colors flex items-center gap-1.5 text-xs font-medium"
                    >
                      {theme === 'dark' ? (
                        <Moon className="w-3.5 h-3.5 text-indigo-300" />
                      ) : (
                        <Sun className="w-3.5 h-3.5 text-amber-500" />
                      )}
                      <span className="capitalize">{theme}</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs text-secondary">Atmospheric Sky FX</span>
                    <button
                      type="button"
                      onClick={toggleDynamicBg}
                      className={`px-2 py-1 rounded-lg text-xs font-medium transition-colors ${
                        dynamicBg
                          ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                          : 'surface-pill text-muted border border-subtle'
                      }`}
                    >
                      {dynamicBg ? 'Enabled' : 'Disabled'}
                    </button>
                  </div>

                  {/* Web Push Alerts */}
                  <div className="pt-2 border-t border-subtle space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-xs text-primary font-medium block">Push Notifications</span>
                        <span className="text-[10px] text-muted block">Severe NWS alerts</span>
                      </div>
                      <button
                        type="button"
                        onClick={handlePushToggle}
                        className={`px-2 py-1 rounded-lg text-xs font-semibold transition-colors ${
                          pushEnabled
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : 'surface-pill text-secondary border border-subtle'
                        }`}
                      >
                        {pushEnabled ? 'Subscribed' : 'Enable'}
                      </button>
                    </div>

                    {pushEnabled && (
                      <button
                        type="button"
                        onClick={handleTestPush}
                        className="w-full py-1 text-[11px] rounded-lg bg-cyan-500/15 text-cyan-300 border border-cyan-500/25 hover:bg-cyan-500/25 transition-colors font-medium text-center"
                      >
                        Send Test Push Notification
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Demo Mode Notice Strip if keys not set */}
      {data?.isDemoMode && (
        <div className="bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-amber-500/20 border-t border-b border-amber-500/30 px-3 sm:px-4 py-1.5 text-center text-[11px] sm:text-xs text-amber-300 flex items-center justify-center gap-1.5 sm:gap-2">
          <AlertCircle className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
          <span className="leading-snug">
            <strong>Simulated Data Active:</strong> Add your OpenWeather &amp; Tomorrow.io keys to{' '}
            <code className="surface-subcard px-1 py-0.5 rounded text-[10px] sm:text-[11px]">.env.local</code> to enable live feeds.
          </span>
        </div>
      )}
    </header>
  );
}
