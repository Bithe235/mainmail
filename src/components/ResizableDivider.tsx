'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';

export interface ResizableDividerProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  defaultValue: number;
  step?: number;
  onChange: (newValue: number) => void;
  onReset?: () => void;
  canCollapse?: boolean;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  className?: string;
  onDragStateChange?: (isDragging: boolean) => void;
}

export default function ResizableDivider({
  id,
  label,
  value,
  min,
  max,
  defaultValue,
  step = 10,
  onChange,
  onReset,
  canCollapse = false,
  isCollapsed = false,
  onToggleCollapse,
  className = '',
  onDragStateChange,
}: ResizableDividerProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const dividerRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<{ startX: number; startValue: number } | null>(null);

  // Notify parent of dragging state to disable transitions
  const updateDragState = useCallback((dragging: boolean) => {
    setIsDragging(dragging);
    if (onDragStateChange) {
      onDragStateChange(dragging);
    }
  }, [onDragStateChange]);

  // Handle pointer down (Mouse, Touch, Stylus)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Only respond to main button
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    e.preventDefault();
    e.stopPropagation();

    // If collapsed and user drags right, uncollapse first
    if (isCollapsed && onToggleCollapse) {
      onToggleCollapse();
    }

    dragStartRef.current = {
      startX: e.clientX,
      startValue: isCollapsed ? min : value,
    };

    updateDragState(true);

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore fallback
    }
  };

  // Handle pointer move
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    e.preventDefault();

    const deltaX = e.clientX - dragStartRef.current.startX;
    let nextVal = dragStartRef.current.startValue + deltaX;

    if (nextVal < min) nextVal = min;
    if (nextVal > max) nextVal = max;

    onChange(Math.round(nextVal));
  };

  // Handle pointer up / cancel
  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDragging) {
      e.preventDefault();
      updateDragState(false);
      dragStartRef.current = null;
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore fallback
      }
    }
  };

  // Keyboard accessibility: "without mouse i can drag"
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const jump = e.shiftKey ? step * 5 : step;

    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      e.stopPropagation();
      if (isCollapsed) return;

      const nextVal = Math.max(min, value - jump);
      onChange(nextVal);
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      if (isCollapsed && onToggleCollapse) {
        onToggleCollapse();
        return;
      }
      const nextVal = Math.min(max, value + jump);
      onChange(nextVal);
    } else if (e.key === 'Home') {
      e.preventDefault();
      if (!isCollapsed) onChange(min);
    } else if (e.key === 'End') {
      e.preventDefault();
      if (isCollapsed && onToggleCollapse) onToggleCollapse();
      onChange(max);
    } else if (e.key === 'Enter' || e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      if (onReset) onReset();
      else onChange(defaultValue);
    } else if ((e.key === 'c' || e.key === 'C') && canCollapse && onToggleCollapse) {
      e.preventDefault();
      onToggleCollapse();
    }
  };

  // Double click resets to default
  const handleDoubleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isCollapsed && onToggleCollapse) {
      onToggleCollapse();
    }
    if (onReset) onReset();
    else onChange(defaultValue);
  };

  // Nudge buttons for touch/accessible clicking without drag
  const handleNudge = (delta: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isCollapsed && delta > 0 && onToggleCollapse) {
      onToggleCollapse();
      return;
    }
    const nextVal = Math.max(min, Math.min(max, value + delta));
    onChange(nextVal);
  };

  // Clean up dragging if unmounted
  useEffect(() => {
    return () => {
      if (onDragStateChange) onDragStateChange(false);
    };
  }, [onDragStateChange]);

  const showTooltip = isDragging || isFocused || isHovered;

  return (
    <div
      ref={dividerRef}
      id={id}
      tabIndex={0}
      role="separator"
      aria-orientation="vertical"
      aria-valuenow={isCollapsed ? 0 : Math.round(value)}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-label={`${label}. Use Left and Right arrow keys to drag without a mouse. Shift+Arrows for larger steps. Enter to reset.`}
      className={`resizable-divider ${isDragging ? 'is-dragging' : ''} ${isFocused ? 'is-focused' : ''} ${isCollapsed ? 'is-collapsed' : ''} ${className}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onDoubleClick={handleDoubleClick}
      title="Drag to resize, or focus and use Arrow keys (No mouse required). Double click to reset."
    >
      {/* Center guideline */}
      <div className="divider-line" />

      {/* Sketch Drag Grip Handle */}
      <div className="divider-handle">
        {/* Collapse toggle if enabled */}
        {canCollapse && onToggleCollapse && (
          <button
            type="button"
            className="divider-collapse-btn"
            onClick={(e) => {
              e.stopPropagation();
              onToggleCollapse();
            }}
            tabIndex={-1}
            title={isCollapsed ? 'Expand panel' : 'Collapse panel (C)'}
            aria-label={isCollapsed ? 'Expand panel' : 'Collapse panel'}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              {isCollapsed ? (
                <polyline points="9 18 15 12 9 6" />
              ) : (
                <polyline points="15 18 9 12 15 6" />
              )}
            </svg>
          </button>
        )}

        {/* Nudge left button */}
        <button
          type="button"
          className="divider-nudge-btn nudge-left"
          onClick={(e) => handleNudge(-step, e)}
          tabIndex={-1}
          title={`Shrink by ${step}px (Arrow Left)`}
          aria-label={`Shrink by ${step}px`}
        >
          ‹
        </button>

        {/* Grip sketch dots */}
        <div className="divider-dots" aria-hidden="true">
          <span className="dot" />
          <span className="dot" />
          <span className="dot" />
        </div>

        {/* Nudge right button */}
        <button
          type="button"
          className="divider-nudge-btn nudge-right"
          onClick={(e) => handleNudge(step, e)}
          tabIndex={-1}
          title={`Grow by ${step}px (Arrow Right)`}
          aria-label={`Grow by ${step}px`}
        >
          ›
        </button>
      </div>

      {/* Floating Status & Keyboard Instruction Tooltip */}
      {showTooltip && (
        <div className="divider-tooltip sketch-box" role="status" aria-live="polite">
          <div className="divider-tooltip-size">
            <strong>{isCollapsed ? 'Collapsed' : `${Math.round(value)}px`}</strong>
            <span className="divider-tooltip-tag">{label}</span>
          </div>
          <div className="divider-tooltip-hint">
            <span>⌨ ◄ / ► to drag (No mouse)</span>
            <span>Shift+◄/► (±{step * 5}px) • ⏎ Reset</span>
          </div>
        </div>
      )}
    </div>
  );
}
