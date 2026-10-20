'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Editor } from '@tiptap/react';

interface TableMenuProps {
  editor: Editor | null;
}

export default function TableMenu({ editor }: TableMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [hoverRows, setHoverRows] = useState(3);
  const [hoverCols, setHoverCols] = useState(3);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!editor) return null;

  const isInTable = editor.isActive('table');

  const insertTable = (rows: number, cols: number) => {
    editor
      .chain()
      .focus()
      .insertTable({ rows, cols, withHeaderRow: true })
      .run();
    setIsOpen(false);
  };

  return (
    <div className="table-menu-container" ref={menuRef} style={{ position: 'relative' }}>
      <button
        type="button"
        className={`compose-action-btn ${isInTable ? 'active' : ''}`}
        title="Insert or Manage Table"
        onClick={() => setIsOpen(!isOpen)}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M3 9h18" />
          <path d="M3 15h18" />
          <path d="M9 3v18" />
          <path d="M15 3v18" />
        </svg>
      </button>

      {isOpen && (
        <div className="sketch-box table-popover">
          {!isInTable ? (
            <div>
              <div className="table-popover-title">
                Insert Table ({hoverRows} × {hoverCols})
              </div>
              <div className="table-grid-selector">
                {[1, 2, 3, 4, 5].map((row) => (
                  <div key={row} style={{ display: 'flex' }}>
                    {[1, 2, 3, 4, 5].map((col) => {
                      const isHighlighted = row <= hoverRows && col <= hoverCols;
                      return (
                        <div
                          key={col}
                          className={`table-cell-picker ${isHighlighted ? 'active' : ''}`}
                          onMouseEnter={() => {
                            setHoverRows(row);
                            setHoverCols(col);
                          }}
                          onClick={() => insertTable(row, col)}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="table-actions-list">
              <div className="table-popover-title">Table Controls</div>
              <button
                type="button"
                className="table-action-item"
                onClick={() => {
                  editor.chain().focus().addRowBefore().run();
                  setIsOpen(false);
                }}
              >
                ➕ Add Row Above
              </button>
              <button
                type="button"
                className="table-action-item"
                onClick={() => {
                  editor.chain().focus().addRowAfter().run();
                  setIsOpen(false);
                }}
              >
                ➕ Add Row Below
              </button>
              <button
                type="button"
                className="table-action-item"
                onClick={() => {
                  editor.chain().focus().deleteRow().run();
                  setIsOpen(false);
                }}
              >
                ➖ Delete Row
              </button>
              <hr style={{ border: 'none', borderTop: '1px dashed var(--paper-grid)', margin: '4px 0' }} />
              <button
                type="button"
                className="table-action-item"
                onClick={() => {
                  editor.chain().focus().addColumnBefore().run();
                  setIsOpen(false);
                }}
              >
                ➕ Add Column Before
              </button>
              <button
                type="button"
                className="table-action-item"
                onClick={() => {
                  editor.chain().focus().addColumnAfter().run();
                  setIsOpen(false);
                }}
              >
                ➕ Add Column After
              </button>
              <button
                type="button"
                className="table-action-item"
                onClick={() => {
                  editor.chain().focus().deleteColumn().run();
                  setIsOpen(false);
                }}
              >
                ➖ Delete Column
              </button>
              <hr style={{ border: 'none', borderTop: '1px dashed var(--paper-grid)', margin: '4px 0' }} />
              <button
                type="button"
                className="table-action-item danger"
                onClick={() => {
                  editor.chain().focus().deleteTable().run();
                  setIsOpen(false);
                }}
              >
                🗑 Delete Entire Table
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

