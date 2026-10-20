'use client';

import React, { useState, useRef, useEffect } from 'react';

interface PanelLayoutMenuProps {
  sidebarWidth: number;
  emailListWidth: number;
  isSidebarCollapsed: boolean;
  onSidebarWidthChange: (val: number) => void;
  onEmailListWidthChange: (val: number) => void;
  onToggleSidebarCollapse: () => void;
  onResetLayout: () => void;
  zoomLevel?: number;
  onZoomChange?: (val: number) => void;
}

export default function PanelLayoutMenu({
  sidebarWidth,
  emailListWidth,
  isSidebarCollapsed,
  onSidebarWidthChange,
  onEmailListWidthChange,
  onToggleSidebarCollapse,
  onResetLayout,
  zoomLevel = 1.08,
  onZoomChange,
}: PanelLayoutMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close on outside click or Escape
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div className="panel-layout-menu-wrapper" ref={menuRef}>
      <button
        type="button"
        className={`btn-sketch panel-layout-btn ${isOpen ? 'active' : ''}`}
        onClick={() => setIsOpen((prev) => !prev)}
        title="Panel Layout & Drag Controls (No Mouse Keyboard Dragging)"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="18" height="18">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
          <line x1="9" y1="3" x2="9" y2="21" />
          <line x1="16" y1="3" x2="16" y2="21" />
        </svg>
        <span>Panels</span>
      </button>

      {isOpen && (
        <div className="panel-layout-dropdown sketch-box" role="dialog" aria-label="Panel Layout Controls">
          <div className="panel-layout-header">
            <h4 className="panel-layout-title">✏ Panel Drag & Zoom</h4>
            <button
              type="button"
              className="panel-layout-close"
              onClick={() => setIsOpen(false)}
              aria-label="Close"
            >
              ✕
            </button>
          </div>

          <div className="panel-layout-body">
            {/* Display Zoom Section */}
            {onZoomChange && (
              <div className="panel-layout-control-group">
                <div className="control-group-header">
                  <span className="control-group-label">🔍 Zoom & Text Scale</span>
                  <span className="control-group-val">{Math.round(zoomLevel * 100)}%</span>
                </div>
                <div className="control-slider-row">
                  <button
                    type="button"
                    className="control-step-btn"
                    onClick={() => onZoomChange(zoomLevel - 0.05)}
                    title="Zoom Out (-5%)"
                    disabled={zoomLevel <= 0.9}
                  >
                    -
                  </button>
                  <input
                    type="range"
                    min={0.9}
                    max={1.35}
                    step={0.02}
                    value={zoomLevel}
                    onChange={(e) => onZoomChange(Number(e.target.value))}
                    className="panel-range-slider"
                  />
                  <button
                    type="button"
                    className="control-step-btn"
                    onClick={() => onZoomChange(zoomLevel + 0.05)}
                    title="Zoom In (+5%)"
                    disabled={zoomLevel >= 1.35}
                  >
                    +
                  </button>
                </div>
                <div className="control-group-actions">
                  <button
                    type="button"
                    className={`btn-sketch-sm ${Math.round(zoomLevel * 100) === 100 ? 'btn-active' : ''}`}
                    onClick={() => onZoomChange(1.0)}
                  >
                    100%
                  </button>
                  <button
                    type="button"
                    className={`btn-sketch-sm ${Math.round(zoomLevel * 100) === 108 ? 'btn-active' : ''}`}
                    onClick={() => onZoomChange(1.08)}
                  >
                    Cozy (108%)
                  </button>
                  <button
                    type="button"
                    className={`btn-sketch-sm ${Math.round(zoomLevel * 100) === 118 ? 'btn-active' : ''}`}
                    onClick={() => onZoomChange(1.18)}
                  >
                    Large (118%)
                  </button>
                </div>
              </div>
            )}

            {/* Sidebar Slider Section */}
            <div className="panel-layout-control-group">
              <div className="control-group-header">
                <span className="control-group-label">Sidebar Section</span>
                <span className="control-group-val">
                  {isSidebarCollapsed ? 'Collapsed' : `${sidebarWidth}px`}
                </span>
              </div>
              <div className="control-slider-row">
                <button
                  type="button"
                  className="control-step-btn"
                  onClick={() => onSidebarWidthChange(Math.max(180, sidebarWidth - 15))}
                  title="Shrink sidebar ([ )"
                  disabled={isSidebarCollapsed}
                >
                  -
                </button>
                <input
                  type="range"
                  min={180}
                  max={450}
                  step={5}
                  value={sidebarWidth}
                  disabled={isSidebarCollapsed}
                  onChange={(e) => onSidebarWidthChange(Number(e.target.value))}
                  className="panel-range-slider"
                />
                <button
                  type="button"
                  className="control-step-btn"
                  onClick={() => onSidebarWidthChange(Math.min(450, sidebarWidth + 15))}
                  title="Grow sidebar (] )"
                  disabled={isSidebarCollapsed}
                >
                  +
                </button>
              </div>
              <div className="control-group-actions">
                <button
                  type="button"
                  className="btn-sketch-sm"
                  onClick={onToggleSidebarCollapse}
                >
                  {isSidebarCollapsed ? '▶ Expand Sidebar' : '◀ Collapse Sidebar'}
                </button>
                <button
                  type="button"
                  className="btn-sketch-sm"
                  onClick={() => onSidebarWidthChange(260)}
                >
                  Reset (260px)
                </button>
              </div>
            </div>

            {/* Email List Slider Section */}
            <div className="panel-layout-control-group">
              <div className="control-group-header">
                <span className="control-group-label">Email List Section</span>
                <span className="control-group-val">{emailListWidth}px</span>
              </div>
              <div className="control-slider-row">
                <button
                  type="button"
                  className="control-step-btn"
                  onClick={() => onEmailListWidthChange(Math.max(260, emailListWidth - 20))}
                  title="Shrink email list ({ )"
                >
                  -
                </button>
                <input
                  type="range"
                  min={260}
                  max={650}
                  step={5}
                  value={emailListWidth}
                  onChange={(e) => onEmailListWidthChange(Number(e.target.value))}
                  className="panel-range-slider"
                />
                <button
                  type="button"
                  className="control-step-btn"
                  onClick={() => onEmailListWidthChange(Math.min(650, emailListWidth + 20))}
                  title="Grow email list (} )"
                >
                  +
                </button>
              </div>
              <div className="control-group-actions">
                <button
                  type="button"
                  className="btn-sketch-sm"
                  onClick={() => onEmailListWidthChange(400)}
                >
                  Default (400px)
                </button>
                <button
                  type="button"
                  className="btn-sketch-sm"
                  onClick={() => onEmailListWidthChange(550)}
                >
                  Wide (550px)
                </button>
              </div>
            </div>

            {/* Drag Without Mouse Keyboard Cheat Sheet */}
            <div className="panel-layout-shortcuts">
              <div className="shortcuts-title">⌨ Drag Without Mouse (Keyboard)</div>
              <ul className="shortcuts-list">
                <li>
                  <kbd>Tab</kbd> to divider $\rightarrow$ <kbd>◄</kbd> / <kbd>►</kbd> arrows to drag
                </li>
                <li>
                  <kbd>Shift</kbd> + <kbd>◄</kbd> / <kbd>►</kbd> jump by 50px
                </li>
                <li>
                  <kbd>[</kbd> / <kbd>]</kbd> global resize sidebar
                </li>
                <li>
                  <kbd>&#123;</kbd> / <kbd>&#125;</kbd> global resize email list
                </li>
                <li>
                  <kbd>Shift+A</kbd> mark all emails as read
                </li>
                <li>
                  <kbd>U</kbd> toggle read/unread on selected email
                </li>
                <li>
                  <kbd>Ctrl+B</kbd> toggle sidebar collapse
                </li>
                <li>
                  <kbd>\</kbd> reset all panel widths & zoom
                </li>
              </ul>
            </div>
          </div>

          <div className="panel-layout-footer">
            <button
              type="button"
              className="btn-sketch"
              style={{ width: '100%', justifyContent: 'center' }}
              onClick={() => {
                onResetLayout();
                setIsOpen(false);
              }}
            >
              ↺ Reset All Panels to Default
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
