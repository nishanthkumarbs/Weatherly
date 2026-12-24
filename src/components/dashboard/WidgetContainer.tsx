'use client';

import React from 'react';
import { useWidgetOrder } from '@/contexts';
import { WidgetId } from '@/types/weather';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ChevronUp, ChevronDown, EyeOff, GripVertical } from 'lucide-react';

interface WidgetContainerProps {
  id: WidgetId;
  children: React.ReactNode;
}

export function WidgetContainer({ id, children }: WidgetContainerProps) {
  const { widgets, moveWidget, toggleWidget } = useWidgetOrder();

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const currentIdx = widgets.findIndex((w) => w.id === id);
  const widgetConfig = widgets[currentIdx];

  // If hidden by user preferences, don't render
  if (widgetConfig && !widgetConfig.enabled) {
    return null;
  }

  const isFirst = currentIdx === 0;
  const isLast = currentIdx === widgets.length - 1;

  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
    zIndex: isDragging ? 50 : undefined,
    opacity: isDragging ? 0.7 : undefined,
  };

  return (
    <div ref={setNodeRef} style={style} className="relative group/widget transition-all">
      {/* Reorder & control bar overlay */}
      <div className="absolute top-3 right-3 z-30 opacity-0 group-hover/widget:opacity-100 focus-within:opacity-100 transition-opacity surface-popover backdrop-blur-md border border-subtle rounded-xl p-1 flex items-center gap-1 shadow-lg">
        {/* Dedicated Drag Handle */}
        <button
          type="button"
          {...attributes}
          {...listeners}
          title="Drag to reorder card"
          aria-label={`Drag to reorder ${widgetConfig?.label || 'widget'}`}
          className="cursor-grab active:cursor-grabbing p-1 rounded-lg text-muted hover:text-cyan-400 surface-pill flex items-center gap-0.5 text-[10px] font-semibold transition-colors"
        >
          <GripVertical className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Drag</span>
        </button>

        <div className="h-3 w-px border-subtle border-l mx-0.5" />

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
