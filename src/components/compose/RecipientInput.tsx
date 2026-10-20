'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Recipient } from '@/types/compose';

interface RecipientInputProps {
  label: string;
  recipients: Recipient[];
  onChange: (recipients: Recipient[]) => void;
  autoFocus?: boolean;
  contacts?: { name: string; address: string }[];
  rightAction?: React.ReactNode;
}

const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

export default function RecipientInput({
  label,
  recipients,
  onChange,
  autoFocus,
  contacts = [],
  rightAction,
}: RecipientInputProps) {
  const [inputValue, setInputValue] = useState('');
  const [isDismissed, setIsDismissed] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const filteredContacts = useMemo(() => {
    if (!inputValue.trim()) return [];
    const lower = inputValue.toLowerCase().trim();
    const existingEmails = new Set(recipients.map((r) => r.email.toLowerCase()));
    const matches = contacts.filter((c) => {
      if (existingEmails.has(c.address.toLowerCase())) return false;
      return (
        c.name.toLowerCase().includes(lower) ||
        c.address.toLowerCase().includes(lower)
      );
    });
    return matches.slice(0, 5);
  }, [inputValue, contacts, recipients]);

  const showSuggestions = !isDismissed && filteredContacts.length > 0 && inputValue.trim().length > 0;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsDismissed(true);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const addRecipient = (raw: string, name?: string) => {
    const clean = raw.trim().replace(/^[<"']|[>"',;]$/g, '');
    if (!clean) return;

    // Check duplicate
    if (recipients.some((r) => r.email.toLowerCase() === clean.toLowerCase())) {
      setInputValue('');
      return;
    }

    const isValid = EMAIL_REGEX.test(clean);
    onChange([...recipients, { email: clean, name: name || undefined, isValid }]);
    setInputValue('');
    setIsDismissed(false);
  };

  const removeRecipient = (index: number) => {
    onChange(recipients.filter((_, i) => i !== index));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (showSuggestions && filteredContacts.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightedIndex((prev) => (prev + 1) % filteredContacts.length);
        return;
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightedIndex((prev) => (prev - 1 + filteredContacts.length) % filteredContacts.length);
        return;
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const selected = filteredContacts[highlightedIndex];
        if (selected) {
          addRecipient(selected.address, selected.name);
          return;
        }
      }
    }

    if (e.key === 'Enter' || e.key === ',' || e.key === ';' || e.key === 'Tab') {
      if (inputValue.trim()) {
        e.preventDefault();
        addRecipient(inputValue);
      }
    } else if (e.key === 'Backspace' && !inputValue && recipients.length > 0) {
      removeRecipient(recipients.length - 1);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasteText = e.clipboardData.getData('text');
    if (!pasteText) return;

    // Split by comma, semicolon, space or newline
    const tokens = pasteText.split(/[,;\n\r\t]+/).map((s) => s.trim()).filter(Boolean);
    if (tokens.length <= 1 && !tokens[0]?.includes(' ')) {
      setInputValue(pasteText);
      setIsDismissed(false);
      return;
    }

    const newRecipients = [...recipients];
    for (const token of tokens) {
      // Check for format: Name <email@example.com>
      const match = token.match(/(?:(.*)<)?([a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})>?/);
      if (match) {
        const name = match[1]?.trim().replace(/^["']|["']$/g, '');
        const email = match[2]?.trim();
        if (email && !newRecipients.some((r) => r.email.toLowerCase() === email.toLowerCase())) {
          newRecipients.push({ email, name: name || undefined, isValid: EMAIL_REGEX.test(email) });
        }
      } else if (token) {
        newRecipients.push({ email: token, isValid: EMAIL_REGEX.test(token) });
      }
    }
    onChange(newRecipients);
    setInputValue('');
  };

  return (
    <div className="compose-recipient-row" ref={containerRef} onClick={() => inputRef.current?.focus()}>
      <span className="recipient-label">{label}</span>

      <div className="recipient-chips-container">
        {recipients.map((r, idx) => (
          <div
            key={idx}
            className={`recipient-chip ${!r.isValid ? 'invalid' : ''}`}
            title={!r.isValid ? 'Invalid email format' : r.email}
          >
            <span className="recipient-chip-text">
              {r.name ? `${r.name} (${r.email})` : r.email}
            </span>
            <button
              type="button"
              className="recipient-chip-remove"
              onClick={(e) => {
                e.stopPropagation();
                removeRecipient(idx);
              }}
            >
              ✕
            </button>
          </div>
        ))}

        <input
          ref={inputRef}
          type="text"
          className="recipient-input-field"
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value);
            setIsDismissed(false);
          }}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onBlur={() => {
            if (inputValue.trim()) {
              addRecipient(inputValue);
            }
          }}
          autoFocus={autoFocus}
          placeholder={recipients.length === 0 ? 'Enter email address...' : ''}
        />
      </div>

      {rightAction && <div className="recipient-right-action">{rightAction}</div>}

      {/* Autocomplete Suggestions */}
      {showSuggestions && (
        <div className="sketch-box recipient-suggestions-dropdown">
          {filteredContacts.map((c, i) => (
            <div
              key={c.address}
              className={`suggestion-item ${i === highlightedIndex ? 'highlighted' : ''}`}
              onMouseDown={(e) => {
                e.preventDefault();
                addRecipient(c.address, c.name);
              }}
            >
              <div className="suggestion-name">{c.name || c.address}</div>
              <div className="suggestion-email">&lt;{c.address}&gt;</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

