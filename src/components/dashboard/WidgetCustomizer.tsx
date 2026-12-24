'use client';

import React, { useState, useEffect } from 'react';
import { useWidgetOrder } from '@/contexts';
import { SlidersHorizontal, RotateCcw, X, Eye, EyeOff, ArrowUp, ArrowDown } from 'lucide-react';

export function WidgetCustomizer() {
  const [isOpen, setIsOpen] = useState(false);
  const { widgets, moveWidget, toggleWidget, resetOrder, isCustomized } = useWidgetOrder();

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  return (
    <>
      {/* Floating Customizer Button */}
      <button
        type="button"
        id="customize-widgets-btn"
        onClick={() => setIsOpen(true)}
        aria-label="Customize Dashboard"
        className="fixed bottom-4 right-3 sm:bottom-6 sm:right-6 z-40 flex items-center gap-2 px-3 py-2 sm:px-4 sm:py-2.5 rounded-full surface-popover text-primary border border-subtle shadow-2xl backdrop-blur-xl transition-all hover:scale-105"
      >
        <SlidersHorizontal className="w-4 h-4 text-cyan-400 flex-shrink-0" />
        <span className="text-xs font-bold">
          <span className="sm:hidden">Customize</span>
          <span className="hidden sm:inline">Customize Dashboard</span>
        </span>
        {isCustomized && (
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
        )}
      </button>

      {/* Modal Drawer */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-sm animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="widget-customizer-title"
        >
          <div className="w-full max-w-lg surface-popover border border-subtle rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-2xl space-y-4 sm:space-y-5 max-h-[88vh] flex flex-col">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-subtle">
              <div className="flex items-center gap-2.5 min-w-0">
                <SlidersHorizontal className="w-5 h-5 text-cyan-400 flex-shrink-0" />
                <div className="min-w-0">
                  <h3 id="widget-customizer-title" className="font-bold text-sm sm:text-base text-primary truncate">Reorder &amp; Toggle Widgets</h3>
                  <p className="text-[11px] sm:text-xs text-muted truncate">Tailor your personal weather dashboard</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close dashboard customizer"
                className="p-1.5 rounded-xl surface-pill text-muted hover:text-primary transition-colors flex-shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Widget List */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
              {widgets.map((w, index) => (
                <div
                  key={w.id}
                  className={`p-2.5 sm:p-3 rounded-xl sm:rounded-2xl border flex items-center justify-between gap-2 sm:gap-3 transition-colors ${
                    w.enabled
                      ? 'surface-pill border-subtle text-primary'
                      : 'surface-subcard border-subtle text-muted opacity-60'
                  }`}
                >
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleWidget(w.id)}
                      aria-label={`${w.enabled ? 'Hide' : 'Show'} ${w.label}`}
                      className={`p-1.5 rounded-lg border transition-colors flex-shrink-0 ${
                        w.enabled
                          ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300'
                          : 'surface-pill border-subtle text-muted'
                      }`}
                    >
                      {w.enabled ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    </button>
                    <span className="text-xs font-semibold truncate">{w.label}</span>
                  </div>

                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => moveWidget(w.id, 'up')}
                      disabled={index === 0}
                      aria-label={`Move ${w.label} up`}
                      className="p-1.5 rounded-lg text-muted hover:text-primary disabled:opacity-20"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveWidget(w.id, 'down')}
                      disabled={index === widgets.length - 1}
                      aria-label={`Move ${w.label} down`}
                      className="p-1.5 rounded-lg text-muted hover:text-primary disabled:opacity-20"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Modal Actions */}
            <div className="pt-3 border-t border-subtle flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={resetOrder}
                className="flex items-center gap-1.5 text-xs text-muted hover:text-primary transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset to Default</span>
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 sm:px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-white font-bold text-xs shadow-lg shadow-cyan-500/25 transition-all"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
