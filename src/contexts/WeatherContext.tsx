'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { WeatherDataResponse, LocationInfo, SavedLocation } from '@/types/weather';

interface WeatherContextType {
  data: WeatherDataResponse | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  currentLocation: { lat: number; lon: number; name: string };
  setLocation: (lat: number, lon: number, name?: string) => void;
  detectUserLocation: () => void;
  refreshWeather: () => Promise<void>;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  searchResults: LocationInfo[];
  searching: boolean;
  activeMapModal: boolean;
  setActiveMapModal: (open: boolean) => void;
  isOffline: boolean;
  cachedTime: string | null;
  savedLocations: SavedLocation[];
  isCurrentLocationSaved: boolean;
  toggleSaveCurrentLocation: () => void;
  removeSavedLocation: (id: string) => void;
}

const WeatherContext = createContext<WeatherContextType | undefined>(undefined);

const DEFAULT_COORDS = {
  lat: parseFloat(process.env.NEXT_PUBLIC_DEFAULT_LAT || '40.7128'),
  lon: parseFloat(process.env.NEXT_PUBLIC_DEFAULT_LON || '-74.0060'),
  name: process.env.NEXT_PUBLIC_DEFAULT_CITY || 'New York',
};

export function WeatherProvider({ children }: { children: React.ReactNode }) {
  const [currentLocation, setCurrentLocation] = useState(DEFAULT_COORDS);
  const [data, setData] = useState<WeatherDataResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [cachedTime, setCachedTime] = useState<string | null>(null);

  // Search autocomplete state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<LocationInfo[]>([]);
  const [searching, setSearching] = useState(false);

  // Modal radar map state
  const [activeMapModal, setActiveMapModal] = useState(false);

  // Saved locations watchlist
  const [savedLocations, setSavedLocations] = useState<SavedLocation[]>([]);

  const syncPushLocation = useCallback(async (lat: number, lon: number, cityName: string) => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager?.getSubscription();
      if (!sub) return;
      await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscription: sub, lat, lon, cityName }),
      });
    } catch {}
  }, []);

  // Fetch weather data
  const fetchWeather = useCallback(async (lat: number, lon: number, cityName?: string, isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      const params = new URLSearchParams({
        lat: lat.toString(),
        lon: lon.toString(),
      });
      if (cityName) params.set('city', cityName);

      const res = await fetch(`/api/weather?${params.toString()}`);
      if (!res.ok) {
        throw new Error(`Failed to fetch weather: ${res.statusText}`);
      }

      const weatherData: WeatherDataResponse = await res.json();
      setData(weatherData);
      setIsOffline(false);

      // Save last location and payload to localStorage for offline access
      try {
        localStorage.setItem(
          'weatherly_last_location',
          JSON.stringify({
            lat,
            lon,
            name: cityName || weatherData.location.name,
          })
        );
        localStorage.setItem('weatherly_cached_payload', JSON.stringify(weatherData));
        localStorage.setItem('weatherly_cached_time', new Date().toISOString());
        setCachedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      } catch {}
    } catch (err: unknown) {
      console.error(err);
      // Try restoring from offline cache if available
      try {
        const cachedPayload = localStorage.getItem('weatherly_cached_payload');
        const savedTime = localStorage.getItem('weatherly_cached_time');
        if (cachedPayload) {
          const parsed = JSON.parse(cachedPayload);
          setData(parsed);
          setIsOffline(true);
          if (savedTime) {
            setCachedTime(new Date(savedTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
          }
          return;
        }
      } catch {}
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial load: check localStorage for saved locations & last location
  useEffect(() => {
    Promise.resolve().then(() => {
      try {
        const savedWatchlist = localStorage.getItem('weatherly_saved_locations');
        if (savedWatchlist) {
          const parsedList = JSON.parse(savedWatchlist);
          if (Array.isArray(parsedList)) {
            setSavedLocations(parsedList);
          }
        }
      } catch {}

      try {
        const saved = localStorage.getItem('weatherly_last_location');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && typeof parsed.lat === 'number' && typeof parsed.lon === 'number') {
            setCurrentLocation(parsed);
            fetchWeather(parsed.lat, parsed.lon, parsed.name);
            return;
          }
        }
      } catch {}

      fetchWeather(DEFAULT_COORDS.lat, DEFAULT_COORDS.lon, DEFAULT_COORDS.name);
    });
  }, [fetchWeather]);

  const makeLocId = (lat: number, lon: number) => `${lat.toFixed(2)}_${lon.toFixed(2)}`;

  const currentLocId = makeLocId(currentLocation.lat, currentLocation.lon);
  const isCurrentLocationSaved = savedLocations.some((l) => l.id === currentLocId);

  const persistSavedLocations = (next: SavedLocation[]) => {
    setSavedLocations(next);
    try {
      localStorage.setItem('weatherly_saved_locations', JSON.stringify(next));
    } catch {}
  };

  const toggleSaveCurrentLocation = () => {
    if (isCurrentLocationSaved) {
      persistSavedLocations(savedLocations.filter((l) => l.id !== currentLocId));
      return;
    }
    const newLoc: SavedLocation = {
      id: currentLocId,
      name: data?.location.name || currentLocation.name,
      country: data?.location.country || undefined,
      lat: currentLocation.lat,
      lon: currentLocation.lon,
      addedAt: new Date().toISOString(),
    };
    const next = [newLoc, ...savedLocations].slice(0, 10);
    persistSavedLocations(next);
    syncPushLocation(newLoc.lat, newLoc.lon, newLoc.name);
  };

  const removeSavedLocation = (id: string) => {
    persistSavedLocations(savedLocations.filter((l) => l.id !== id));
  };

  // Handle location update
  const setLocation = (lat: number, lon: number, name?: string) => {
    const locName = name || `${lat.toFixed(2)}, ${lon.toFixed(2)}`;
    setCurrentLocation({ lat, lon, name: locName });
    fetchWeather(lat, lon, locName);
    syncPushLocation(lat, lon, locName);
    setSearchQuery('');
    setSearchResults([]);
  };

  // Browser Geolocation
  const detectUserLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }

    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        // Try reverse geocoding via API
        try {
          const revRes = await fetch(`/api/geocoding?lat=${lat}&lon=${lon}`);
          if (revRes.ok) {
            const revData = await revRes.json();
            const resolvedName = revData[0]?.name ? `${revData[0].name}, ${revData[0].country}` : 'Current Location';
            setLocation(lat, lon, resolvedName);
            return;
          }
        } catch {}
        setLocation(lat, lon, 'Current Location');
      },
      (err) => {
        console.warn('Geolocation error:', err);
        setLoading(false);
        alert('Could not access your location. Please check browser permissions.');
      },
      { timeout: 10000, enableHighAccuracy: false }
    );
  };

  const refreshWeather = async () => {
    await fetchWeather(currentLocation.lat, currentLocation.lon, currentLocation.name, true);
  };

  // Debounced autocomplete search
  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 2) {
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setSearching(true);
        const res = await fetch(`/api/geocoding?q=${encodeURIComponent(searchQuery.trim())}`);
        if (res.ok) {
          const data = await res.json();
          setSearchResults(data);
        }
      } catch (err) {
        console.error('Search failed:', err);
      } finally {
        setSearching(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const visibleSearchResults = searchQuery.trim().length >= 2 ? searchResults : [];

  return (
    <WeatherContext.Provider
      value={{
        data,
        loading,
        refreshing,
        error,
        currentLocation,
        setLocation,
        detectUserLocation,
        refreshWeather,
        searchQuery,
        setSearchQuery,
        searchResults: visibleSearchResults,
        searching,
        activeMapModal,
        setActiveMapModal,
        isOffline,
        cachedTime,
        savedLocations,
        isCurrentLocationSaved,
        toggleSaveCurrentLocation,
        removeSavedLocation,
      }}
    >
      {children}
    </WeatherContext.Provider>
  );
}

export function useWeather() {
  const ctx = useContext(WeatherContext);
  if (!ctx) throw new Error('useWeather must be used within a WeatherProvider');
  return ctx;
}
