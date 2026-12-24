'use client';

import React from 'react';
import { useWeather } from '@/contexts';
import { Bookmark, MapPin, Plus, X } from 'lucide-react';

export function SavedLocationsBar() {
  const {
    savedLocations,
    currentLocation,
    setLocation,
    isCurrentLocationSaved,
    toggleSaveCurrentLocation,
    removeSavedLocation,
  } = useWeather();

  const activeId = `${currentLocation.lat.toFixed(2)}_${currentLocation.lon.toFixed(2)}`;

  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
      <div className="flex items-center gap-1.5 text-xs text-muted font-semibold flex-shrink-0 pr-1">
        <Bookmark className="w-3.5 h-3.5 text-cyan-400" />
        <span className="hidden sm:inline">Watchlist:</span>
      </div>

      {savedLocations.map((loc) => {
        const isActive = loc.id === activeId;
        return (
          <div
            key={loc.id}
            className={`group flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-full text-xs font-semibold border transition-all flex-shrink-0 ${
              isActive
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 shadow-sm'
                : 'surface-pill text-secondary border-subtle hover:border-cyan-500/30'
            }`}
          >
            <button
              type="button"
              onClick={() => setLocation(loc.lat, loc.lon, loc.country ? `${loc.name}, ${loc.country}` : loc.name)}
              className="flex items-center gap-1.5"
            >
              <MapPin className="w-3 h-3 text-cyan-400" />
              <span>{loc.name}</span>
            </button>
            <button
              type="button"
              onClick={() => removeSavedLocation(loc.id)}
              title={`Remove ${loc.name} from watchlist`}
              aria-label={`Remove ${loc.name} from watchlist`}
              className="p-0.5 rounded-full text-muted hover:text-rose-400 transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        );
      })}

      {!isCurrentLocationSaved && (
        <button
          type="button"
          onClick={toggleSaveCurrentLocation}
          className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold surface-pill border border-dashed border-subtle text-muted hover:text-cyan-400 hover:border-cyan-500/40 transition-all flex-shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Pin {currentLocation.name.split(',')[0]}</span>
        </button>
      )}
    </div>
  );
}
