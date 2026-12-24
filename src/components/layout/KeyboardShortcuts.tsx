'use client';

import React, { useEffect, useState } from 'react';
import { useWeather, useUnits } from '@/contexts';
import { Keyboard, X } from 'lucide-react';

const SHORTCUTS = [
  { key: '/', description: 'Focus city search input' },
  { key: 'u', description: 'Toggle temperature unit (°C / °F)' },
  { key: 'm', description: 'Toggle fullscreen radar map' },
  { key: '?', description: 'Show / hide keyboard shortcuts' },
  { key: 'Esc', description: 'Close open modal or popover' },
];

export function KeyboardShortcuts() {
  const { activeMapModal, setActiveMapModal } = useWeather();
  const { toggleTempUnit } = useUnits();
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        if (helpOpen) setHelpOpen(false);
        if (activeMapModal) setActiveMapModal(false);
        return;
      }

      if (isTyping || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '/') {
        e.preventDefault();
        const input = document.getElementById('city-search-input');
        input?.focus();
      } else if (e.key.toLowerCase() === 'u') {
        e.preventDefault();
        toggleTempUnit();
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        setActiveMapModal(!activeMapModal);
      } else if (e.key === '?') {
        e.preventDefault();
        setHelpOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeMapModal, setActiveMapModal, toggleTempUnit, helpOpen]);

  if (!helpOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-dialog-title"
    >
      <div className="w-full max-w-sm surface-popover border border-subtle rounded-3xl p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-subtle">
          <div className="flex items-center gap-2">
            <Keyboard className="w-5 h-5 text-cyan-400" />
            <h2 id="shortcuts-dialog-title" className="font-bold text-base text-primary">
              Keyboard Shortcuts
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setHelpOpen(false)}
            aria-label="Close keyboard shortcuts dialog"
            className="p-1.5 rounded-xl surface-pill text-muted hover:text-primary transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ul className="space-y-2.5 text-xs">
          {SHORTCUTS.map((s) => (
            <li key={s.key} className="flex items-center justify-between gap-4">
              <span className="text-secondary">{s.description}</span>
              <kbd className="px-2 py-1 rounded-lg surface-subcard border border-subtle font-mono font-bold text-cyan-400">
                {s.key}
              </kbd>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
