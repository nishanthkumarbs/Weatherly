'use client';

import React from 'react';
import { useWidgetOrder } from '@/contexts';
import { WidgetId } from '@/types/weather';
import { ChevronUp, ChevronDown, EyeOff } from 'lucide-react';

interface WidgetContainerProps {
  id: WidgetId;
  children: React.ReactNode;
}

export function WidgetContainer({ id, children }: WidgetContainerProps) {
  const { widgets, moveWidget, toggleWidget } = useWidgetOrder();

  const currentIdx = widgets.findIndex((w) => w.id === id);
  const widgetConfig = widgets[currentIdx];

  // If hidden by user preferences, don't render
  if (widgetConfig && !widgetConfig.enabled) {
    return null;
  }

  const isFirst = currentIdx === 0;
  const isLast = currentIdx === widgets.length - 1;

  return (
    <div className="relative group/widget transition-all min-w-0">
      {/* Reorder & visibility quick bar (desktop hover/focus) */}
      <div className="hidden sm:flex absolute top-3 right-3 z-30 opacity-0 group-hover/widget:opacity-100 focus-within:opacity-100 transition-opacity surface-popover backdrop-blur-md border border-subtle rounded-xl p-1 items-center gap-1 shadow-lg">
        <button
          type="button"
          onClick={() => moveWidget(id, 'up')}
          disabled={isFirst}
          title="Move widget up"
          aria-label={`Move ${widgetConfig?.label || 'widget'} up`}
          className="p-1 rounded-lg text-secondary hover:text-primary disabled:opacity-30"
        >
          <ChevronUp className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => moveWidget(id, 'down')}
          disabled={isLast}
          title="Move widget down"
          aria-label={`Move ${widgetConfig?.label || 'widget'} down`}
          className="p-1 rounded-lg text-secondary hover:text-primary disabled:opacity-30"
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => toggleWidget(id)}
          title="Hide this widget"
          aria-label={`Hide ${widgetConfig?.label || 'widget'}`}
          className="p-1 rounded-lg text-muted hover:text-rose-400"
        >
          <EyeOff className="w-3.5 h-3.5" />
        </button>
      </div>

      {children}
    </div>
  );
}
