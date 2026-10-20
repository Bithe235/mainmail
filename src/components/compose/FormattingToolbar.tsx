'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Editor } from '@tiptap/react';

interface FormattingToolbarProps {
  editor: Editor | null;
  onOpenLinkModal: () => void;
}

const INK_COLORS = [
  { name: 'Ink Charcoal', color: '#2c2c2c' },
  { name: 'Pencil Gray', color: '#6b6b5e' },
  { name: 'Blue Ink', color: '#2b5ea7' },
  { name: 'Light Blue', color: '#4a8fd4' },
  { name: 'Red Ink', color: '#c23b22' },
  { name: 'Green Ink', color: '#3a7d44' },
  { name: 'Purple Ink', color: '#7b3294' },
  { name: 'Brown Ink', color: '#8c510a' },
];

const HIGHLIGHT_COLORS = [
  { name: 'None', color: 'transparent' },
  { name: 'Yellow Pastel', color: '#fff3b0' },
  { name: 'Blue Pastel', color: '#cce5ff' },
  { name: 'Green Pastel', color: '#d4edda' },
  { name: 'Pink Pastel', color: '#f8d7da' },
  { name: 'Peach Pastel', color: '#ffe5d9' },
  { name: 'Lavender', color: '#e8dff5' },
];

const FONT_FAMILIES = [
  { label: 'Notebook Hand', value: "'Patrick Hand', cursive" },
  { label: 'Sketch Fountain', value: "'Caveat', cursive" },
  { label: 'Sans Serif', value: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" },
  { label: 'Serif', value: "Georgia, 'Times New Roman', serif" },
  { label: 'Monospace', value: "ui-monospace, Menlo, Monaco, 'Courier New', monospace" },
  { label: 'Comic', value: "'Comic Sans MS', cursive" },
];

export default function FormattingToolbar({ editor, onOpenLinkModal }: FormattingToolbarProps) {
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showAlignMenu, setShowAlignMenu] = useState(false);
  const colorPickerRef = useRef<HTMLDivElement>(null);
  const alignMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (colorPickerRef.current && !colorPickerRef.current.contains(event.target as Node)) {
        setShowColorPicker(false);
      }
      if (alignMenuRef.current && !alignMenuRef.current.contains(event.target as Node)) {
        setShowAlignMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!editor) return null;

  const currentFont = FONT_FAMILIES.find(f => editor.isActive('textStyle', { fontFamily: f.value }))?.value || FONT_FAMILIES[0].value;

  const handleSetFontSize = (size: string) => {
    if (size === 'normal') {
      if (editor.isActive('heading')) {
        editor.chain().focus().setParagraph().run();
      } else {
        editor.chain().focus().run();
      }
    } else if (size === 'small') {
      editor.chain().focus().setParagraph().run();
      // Apply style or mark
      const sel = editor.state.selection;
      if (!sel.empty) {
        editor.chain().focus().setMark('textStyle', { fontSize: '13px' }).run();
      }
    } else if (size === 'large') {
      editor.chain().focus().toggleHeading({ level: 3 }).run();
    } else if (size === 'huge') {
      editor.chain().focus().toggleHeading({ level: 2 }).run();
    }
  };

  return (
    <div className="formatting-toolbar" role="toolbar" aria-label="Formatting options">
      {/* Undo / Redo */}
      <div className="toolbar-group">
        <button
          type="button"
          className="toolbar-btn"
          title="Undo (Ctrl+Z)"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <polyline points="1,4 1,10 7,10" />
            <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
          </svg>
        </button>
        <button
          type="button"
          className="toolbar-btn"
          title="Redo (Ctrl+Y)"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <polyline points="23,4 23,10 17,10" />
            <path d="M20.49 15a9 9 0 1 1-2.13-9.36L23 10" />
          </svg>
        </button>
      </div>

      <div className="toolbar-separator" />

      {/* Font Family */}
      <div className="toolbar-group">
        <select
          className="toolbar-select font-family-select"
          value={currentFont}
          onChange={(e) => {
            const font = e.target.value;
            if (font) {
              editor.chain().focus().setFontFamily(font).run();
            } else {
              editor.chain().focus().unsetFontFamily().run();
            }
          }}
          title="Font Family"
        >
          {FONT_FAMILIES.map((font) => (
            <option key={font.value} value={font.value} style={{ fontFamily: font.value }}>
              {font.label}
            </option>
          ))}
        </select>
      </div>

      {/* Font Size */}
      <div className="toolbar-group">
        <select
          className="toolbar-select font-size-select"
          onChange={(e) => handleSetFontSize(e.target.value)}
          value={
            editor.isActive('heading', { level: 2 })
              ? 'huge'
              : editor.isActive('heading', { level: 3 })
              ? 'large'
              : 'normal'
          }
          title="Font Size"
        >
          <option value="small">Small</option>
          <option value="normal">Normal</option>
          <option value="large">Large</option>
          <option value="huge">Huge</option>
        </select>
      </div>

      <div className="toolbar-separator" />

      {/* Basic Marks: Bold, Italic, Underline, Strike */}
      <div className="toolbar-group">
        <button
          type="button"
          className={`toolbar-btn ${editor.isActive('bold') ? 'active' : ''}`}
          title="Bold (Ctrl+B)"
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <strong>B</strong>
        </button>
        <button
          type="button"
          className={`toolbar-btn ${editor.isActive('italic') ? 'active' : ''}`}
          title="Italic (Ctrl+I)"
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <em>I</em>
        </button>
        <button
          type="button"
          className={`toolbar-btn ${editor.isActive('underline') ? 'active' : ''}`}
          title="Underline (Ctrl+U)"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          <u>U</u>
        </button>
        <button
          type="button"
          className={`toolbar-btn ${editor.isActive('strike') ? 'active' : ''}`}
          title="Strikethrough"
          onClick={() => editor.chain().focus().toggleStrike().run()}
        >
          <s>S</s>
        </button>
      </div>

      <div className="toolbar-separator" />

      {/* Color Picker Toggle */}
      <div className="toolbar-group" ref={colorPickerRef} style={{ position: 'relative' }}>
        <button
          type="button"
          className={`toolbar-btn ${showColorPicker ? 'active' : ''}`}
          title="Text & Highlight Color"
          onClick={() => setShowColorPicker(!showColorPicker)}
        >
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1 }}>
            <span style={{ fontWeight: 'bold', fontSize: 13 }}>A</span>
            <span style={{ width: 14, height: 3, background: 'var(--red-ink)', marginTop: 1, borderRadius: 1 }} />
          </div>
        </button>

        {showColorPicker && (
          <div className="color-picker-popover">
            <div className="color-section-title">Text Ink Color</div>
            <div className="color-swatch-grid">
              {INK_COLORS.map((c) => (
                <button
                  key={c.color}
                  type="button"
                  className="color-swatch-btn"
                  style={{ backgroundColor: c.color }}
                  title={c.name}
                  onClick={() => {
                    editor.chain().focus().setColor(c.color).run();
                    setShowColorPicker(false);
                  }}
                />
              ))}
            </div>

            <div className="color-section-title" style={{ marginTop: 8 }}>Highlighter Color</div>
            <div className="color-swatch-grid">
              {HIGHLIGHT_COLORS.map((c) => (
                <button
                  key={c.color}
                  type="button"
                  className="color-swatch-btn"
                  style={{
                    backgroundColor: c.color === 'transparent' ? '#ffffff' : c.color,
                    border: '1px solid var(--pencil)',
                  }}
                  title={c.name}
                  onClick={() => {
                    if (c.color === 'transparent') {
                      editor.chain().focus().unsetHighlight().run();
                    } else {
                      editor.chain().focus().setHighlight({ color: c.color }).run();
                    }
                    setShowColorPicker(false);
                  }}
                >
                  {c.color === 'transparent' && <span style={{ fontSize: 10, color: 'var(--red-ink)' }}>✕</span>}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="toolbar-separator" />

      {/* Alignment dropdown */}
      <div className="toolbar-group" ref={alignMenuRef} style={{ position: 'relative' }}>
        <button
          type="button"
          className={`toolbar-btn ${showAlignMenu ? 'active' : ''}`}
          title="Alignment"
          onClick={() => setShowAlignMenu(!showAlignMenu)}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <line x1="17" y1="10" x2="3" y2="10" />
            <line x1="21" y1="6" x2="3" y2="6" />
            <line x1="21" y1="14" x2="3" y2="14" />
            <line x1="17" y1="18" x2="3" y2="18" />
          </svg>
        </button>

        {showAlignMenu && (
          <div className="align-menu-popover">
            <button
              type="button"
              className={`toolbar-btn ${editor.isActive({ textAlign: 'left' }) ? 'active' : ''}`}
              title="Align Left"
              onClick={() => {
                editor.chain().focus().setTextAlign('left').run();
                setShowAlignMenu(false);
              }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="17" y1="10" x2="3" y2="10" />
                <line x1="21" y1="6" x2="3" y2="6" />
                <line x1="21" y1="14" x2="3" y2="14" />
                <line x1="17" y1="18" x2="3" y2="18" />
              </svg>
            </button>
            <button
              type="button"
              className={`toolbar-btn ${editor.isActive({ textAlign: 'center' }) ? 'active' : ''}`}
              title="Align Center"
              onClick={() => {
                editor.chain().focus().setTextAlign('center').run();
                setShowAlignMenu(false);
              }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="18" y1="10" x2="6" y2="10" />
                <line x1="21" y1="6" x2="3" y2="6" />
                <line x1="21" y1="14" x2="3" y2="14" />
                <line x1="18" y1="18" x2="6" y2="18" />
              </svg>
            </button>
            <button
              type="button"
              className={`toolbar-btn ${editor.isActive({ textAlign: 'right' }) ? 'active' : ''}`}
              title="Align Right"
              onClick={() => {
                editor.chain().focus().setTextAlign('right').run();
                setShowAlignMenu(false);
              }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="21" y1="10" x2="7" y2="10" />
                <line x1="21" y1="6" x2="3" y2="6" />
                <line x1="21" y1="14" x2="3" y2="14" />
                <line x1="21" y1="18" x2="7" y2="18" />
              </svg>
            </button>
            <button
              type="button"
              className={`toolbar-btn ${editor.isActive({ textAlign: 'justify' }) ? 'active' : ''}`}
              title="Justify"
              onClick={() => {
                editor.chain().focus().setTextAlign('justify').run();
                setShowAlignMenu(false);
              }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="21" y1="10" x2="3" y2="10" />
                <line x1="21" y1="6" x2="3" y2="6" />
                <line x1="21" y1="14" x2="3" y2="14" />
                <line x1="21" y1="18" x2="3" y2="18" />
              </svg>
            </button>
          </div>
        )}
      </div>

      {/* Lists */}
      <div className="toolbar-group">
        <button
          type="button"
          className={`toolbar-btn ${editor.isActive('orderedList') ? 'active' : ''}`}
          title="Numbered List"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <line x1="10" y1="6" x2="21" y2="6" />
            <line x1="10" y1="12" x2="21" y2="12" />
            <line x1="10" y1="18" x2="21" y2="18" />
            <path d="M4 6h1v4" />
            <path d="M4 10h2" />
            <path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1" />
          </svg>
        </button>
        <button
          type="button"
          className={`toolbar-btn ${editor.isActive('bulletList') ? 'active' : ''}`}
          title="Bulleted List"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <line x1="9" y1="6" x2="20" y2="6" />
            <line x1="9" y1="12" x2="20" y2="12" />
            <line x1="9" y1="18" x2="20" y2="18" />
            <circle cx="4" cy="6" r="2" fill="currentColor" />
            <circle cx="4" cy="12" r="2" fill="currentColor" />
            <circle cx="4" cy="18" r="2" fill="currentColor" />
          </svg>
        </button>
      </div>

      {/* Blockquote & Link */}
      <div className="toolbar-group">
        <button
          type="button"
          className={`toolbar-btn ${editor.isActive('blockquote') ? 'active' : ''}`}
          title="Blockquote"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M3 21c3 0 7-1 7-8V5c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v6c0 1.1.9 2 2 2 0 4-1 6-3 6v2z" />
            <path d="M15 21c3 0 7-1 7-8V5c0-1.1-.9-2-2-2h-4c-1.1 0-2 .9-2 2v6c0 1.1.9 2 2 2 0 4-1 6-3 6v2z" />
          </svg>
        </button>
        <button
          type="button"
          className={`toolbar-btn ${editor.isActive('link') ? 'active' : ''}`}
          title="Insert Link (Ctrl+K)"
          onClick={onOpenLinkModal}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
          </svg>
        </button>
      </div>

      <div className="toolbar-separator" />

      {/* Clear Formatting */}
      <div className="toolbar-group">
        <button
          type="button"
          className="toolbar-btn"
          title="Remove Formatting"
          onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
        >
          <span style={{ textDecoration: 'line-through', fontWeight: 'bold' }}>T</span>
        </button>
      </div>
    </div>
  );
}
