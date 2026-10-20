'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Editor } from '@tiptap/react';

interface AiAssistantPopoverProps {
  editor: Editor | null;
}

export default function AiAssistantPopover({ editor }: AiAssistantPopoverProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [promptInput, setPromptInput] = useState('');
  const [generatedResult, setGeneratedResult] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!editor) return null;

  const handleAction = async (actionType: 'grammar' | 'professional' | 'friendly' | 'concise' | 'expand' | 'prompt') => {
    setIsProcessing(true);
    const { from, to } = editor.state.selection;
    const selectedText = editor.state.doc.textBetween(from, to, ' ');
    const fullText = editor.getText();
    const sourceText = selectedText.trim() || fullText.trim() || promptInput.trim();

    // Simulated / fallback intelligent text transformation
    setTimeout(() => {
      let result = '';
      if (actionType === 'grammar') {
        result = sourceText
          .replace(/\bi\b/g, 'I')
          .replace(/(\. )([a-z])/g, (_, p1, p2) => p1 + p2.toUpperCase())
          .replace(/\s+/g, ' ')
          .trim();
        if (!result.endsWith('.') && !result.endsWith('!') && !result.endsWith('?')) result += '.';
      } else if (actionType === 'professional') {
        result = `Dear recipient,\n\nI am writing to formally follow up regarding our previous discussion. ${sourceText}\n\nPlease let me know if you require any further information.\n\nSincerely,\n`;
      } else if (actionType === 'friendly') {
        result = `Hi there!\n\nHope you're having a wonderful week! Just wanted to quickly share: ${sourceText}\n\nLet me know what you think! Cheers,\n`;
      } else if (actionType === 'concise') {
        result = sourceText.split('.').slice(0, 2).join('.').trim() + '.';
      } else if (actionType === 'expand') {
        result = `${sourceText}\n\nFurthermore, this ensures all relevant deliverables are aligned with expectations, and we can coordinate our next milestones seamlessly.`;
      } else if (actionType === 'prompt') {
        result = `<p>Hi there,</p><p>Regarding your request: <em>"${promptInput}"</em>.</p><p>Here are the relevant details you requested. Please let me know if you need any adjustments or further clarification.</p><p>Best regards,</p>`;
      }

      setGeneratedResult(result);
      setIsProcessing(false);
    }, 400);
  };

  const handleInsert = () => {
    if (!generatedResult || !editor) return;
    const { from, to } = editor.state.selection;
    if (from !== to) {
      editor.chain().focus().deleteRange({ from, to }).insertContent(generatedResult).run();
    } else {
      editor.chain().focus().insertContent(generatedResult).run();
    }
    setGeneratedResult('');
    setPromptInput('');
    setIsOpen(false);
  };

  return (
    <div className="ai-assistant-container" ref={popoverRef} style={{ position: 'relative' }}>
      <button
        type="button"
        className={`compose-action-btn ${isOpen ? 'active' : ''}`}
        title="AI Writing Assistant"
        onClick={() => setIsOpen(!isOpen)}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
        </svg>
      </button>

      {isOpen && (
        <div className="sketch-box ai-assistant-popover">
          <div className="ai-popover-header">
            <span>✨ AI Writing Assistant</span>
            <button type="button" className="submodal-close-btn" onClick={() => setIsOpen(false)}>✕</button>
          </div>

          <div className="ai-popover-body">
            <div className="ai-quick-actions">
              <button
                type="button"
                className="ai-action-chip"
                onClick={() => handleAction('grammar')}
                disabled={isProcessing}
              >
                ✏️ Fix Grammar
              </button>
              <button
                type="button"
                className="ai-action-chip"
                onClick={() => handleAction('professional')}
                disabled={isProcessing}
              >
                👔 Make Professional
              </button>
              <button
                type="button"
                className="ai-action-chip"
                onClick={() => handleAction('friendly')}
                disabled={isProcessing}
              >
                😊 Make Friendly
              </button>
              <button
                type="button"
                className="ai-action-chip"
                onClick={() => handleAction('concise')}
                disabled={isProcessing}
              >
                ✂️ Make Concise
              </button>
              <button
                type="button"
                className="ai-action-chip"
                onClick={() => handleAction('expand')}
                disabled={isProcessing}
              >
                📝 Expand
              </button>
            </div>

            <div className="ai-prompt-box">
              <input
                type="text"
                placeholder="Or prompt: 'Draft a thank you email'..."
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && promptInput.trim()) {
                    e.preventDefault();
                    handleAction('prompt');
                  }
                }}
                className="sketch-input"
              />
              <button
                type="button"
                className="btn-sketch primary"
                disabled={!promptInput.trim() || isProcessing}
                onClick={() => handleAction('prompt')}
                style={{ padding: '4px 10px', fontSize: 14 }}
              >
                {isProcessing ? 'Thinking...' : 'Generate'}
              </button>
            </div>

            {generatedResult && (
              <div className="ai-result-preview">
                <div className="ai-result-label">Generated Preview:</div>
                <div className="ai-result-text">{generatedResult}</div>
                <div className="ai-result-actions">
                  <button type="button" className="btn-sketch primary" onClick={handleInsert}>
                    Insert into Email
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

