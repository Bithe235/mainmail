'use client';

import React, { useState } from 'react';
import { Editor } from '@tiptap/react';

interface LinkModalProps {
  editor: Editor | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function LinkModal({ editor, isOpen, onClose }: LinkModalProps) {
  if (!isOpen || !editor) return null;

  return <LinkModalInner editor={editor} onClose={onClose} />;
}

function LinkModalInner({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const initialUrl = editor.getAttributes('link').href || '';
  const { from, to } = editor.state.selection;
  const initialText = editor.state.doc.textBetween(from, to, ' ');

  const [url, setUrl] = useState(initialUrl);
  const [text, setText] = useState(initialText);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      onClose();
      return;
    }

    let formattedUrl = url.trim();
    if (!/^https?:\/\//i.test(formattedUrl) && !/^mailto:/i.test(formattedUrl)) {
      formattedUrl = 'https://' + formattedUrl;
    }

    if (text.trim() && text !== editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to)) {
      editor
        .chain()
        .focus()
        .insertContent(`<a href="${formattedUrl}">${text.trim()}</a>`)
        .run();
    } else {
      editor
        .chain()
        .focus()
        .extendMarkRange('link')
        .setLink({ href: formattedUrl })
        .run();
    }

    onClose();
  };

  const handleRemove = () => {
    editor.chain().focus().extendMarkRange('link').unsetLink().run();
    onClose();
  };

  return (
    <div className="compose-submodal-overlay" onClick={onClose}>
      <div className="sketch-box compose-submodal" onClick={(e) => e.stopPropagation()}>
        <div className="submodal-header">
          <span>🔗 Insert / Edit Hyperlink</span>
          <button type="button" className="submodal-close-btn" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSave} className="submodal-body">
          <div className="submodal-field">
            <label>Text to display</label>
            <input
              type="text"
              placeholder="e.g. My Website"
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="sketch-input"
            />
          </div>

          <div className="submodal-field">
            <label>Web address (URL)</label>
            <input
              type="text"
              placeholder="https://example.com"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              autoFocus
              className="sketch-input"
            />
          </div>

          <div className="submodal-footer">
            {editor.isActive('link') && (
              <button
                type="button"
                className="btn-sketch danger"
                onClick={handleRemove}
                style={{ marginRight: 'auto' }}
              >
                Remove Link
              </button>
            )}
            <button type="button" className="btn-sketch" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-sketch primary" disabled={!url.trim()}>
              Apply
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

