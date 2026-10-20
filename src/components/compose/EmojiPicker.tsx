'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Editor } from '@tiptap/react';

interface EmojiPickerProps {
  editor: Editor | null;
}

const EMOJI_CATEGORIES = [
  {
    name: 'Smileys',
    emojis: ['😀', '😃', '😄', '😁', '😆', '😅', '😂', '🙂', '😉', '😊', '😇', '🥰', '😍', '🤩', '😘', '😋', '😜', '🤔', '🤫', '🤗', '😎', '🥳', '🥺', '😭', '🤯', '😱'],
  },
  {
    name: 'Gestures',
    emojis: ['👍', '👎', '👌', '✌️', '🤞', '🤝', '👏', '🙌', '🙏', '💪', '👋', '✍️', '✨', '🔥', '🎉', '💡', '❤️', '⭐', '💯', '🚀'],
  },
  {
    name: 'Office & Notes',
    emojis: ['✉️', '📧', '📨', '📩', '📝', '✏️', '✒️', '📎', '📌', '📅', '📆', '📊', '📈', '📋', '📁', '💼', '⏰', '⏳', '☕', '💡'],
  },
  {
    name: 'Sketch Symbols',
    emojis: ['✅', '❌', '❓', '❗', '⚠️', '⭐', '🌟', '🎯', '🚩', '🏷️', '🔒', '🔑', '💬', '🔔', '📢', '🏷️', '🎁', '⚡', '☕', '☕'],
  },
];

export default function EmojiPicker({ editor }: EmojiPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectEmoji = (emoji: string) => {
    if (editor) {
      editor.chain().focus().insertContent(emoji).run();
    }
    setIsOpen(false);
  };

  return (
    <div className="emoji-picker-container" ref={pickerRef} style={{ position: 'relative' }}>
      <button
        type="button"
        className={`compose-action-btn ${isOpen ? 'active' : ''}`}
        title="Insert Emoji"
        onClick={() => setIsOpen(!isOpen)}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="10" />
          <path d="M8 14s1.5 2 4 2 4-2 4-2" />
          <line x1="9" y1="9" x2="9.01" y2="9" />
          <line x1="15" y1="9" x2="15.01" y2="9" />
        </svg>
      </button>

      {isOpen && (
        <div className="sketch-box emoji-popover">
          <div className="emoji-tabs">
            {EMOJI_CATEGORIES.map((cat, idx) => (
              <button
                key={cat.name}
                type="button"
                className={`emoji-tab-btn ${activeTab === idx ? 'active' : ''}`}
                onClick={() => setActiveTab(idx)}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="emoji-grid">
            {EMOJI_CATEGORIES[activeTab].emojis.map((emoji, i) => (
              <button
                key={i}
                type="button"
                className="emoji-item-btn"
                onClick={() => handleSelectEmoji(emoji)}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

