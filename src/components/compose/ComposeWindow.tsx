'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Editor } from '@tiptap/react';
import {
  ComposeWindowState,
  Recipient,
  AttachmentItem,
  EmailSignature,
  EmailTemplate,
} from '@/types/compose';
import RichTextEditor from './RichTextEditor';
import FormattingToolbar from './FormattingToolbar';
import RecipientInput from './RecipientInput';
import AttachmentList from './AttachmentList';
import LinkModal from './LinkModal';
import TableMenu from './TableMenu';
import EmojiPicker from './EmojiPicker';
import AiAssistantPopover from './AiAssistantPopover';
import SignatureManagerModal, { loadSignaturesFromStorage } from './SignatureManagerModal';
import TemplateManagerModal, { loadTemplatesFromStorage } from './TemplateManagerModal';

interface ComposeWindowProps {
  state: ComposeWindowState;
  onUpdateState: (id: string, updates: Partial<ComposeWindowState>) => void;
  onClose: (id: string) => void;
  onSend: (draft: ComposeWindowState) => Promise<void>;
  onScheduleSend?: (draft: ComposeWindowState, scheduleDate: Date) => void;
  onDiscard: (id: string) => void;
  contacts?: { name: string; address: string }[];
  index: number;
}

export default function ComposeWindow({
  state,
  onUpdateState,
  onClose,
  onSend,
  onScheduleSend,
  onDiscard,
  contacts = [],
  index,
}: ComposeWindowProps) {
  const [editor, setEditor] = useState<Editor | null>(null);
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
  const [isSignatureModalOpen, setIsSignatureModalOpen] = useState(false);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [showScheduleMenu, setShowScheduleMenu] = useState(false);
  const [showSignatureMenu, setShowSignatureMenu] = useState(false);
  const [showTemplateMenu, setShowTemplateMenu] = useState(false);
  const [signatures, setSignatures] = useState<EmailSignature[]>([]);
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const scheduleMenuRef = useRef<HTMLDivElement>(null);
  const signatureMenuRef = useRef<HTMLDivElement>(null);
  const templateMenuRef = useRef<HTMLDivElement>(null);
  const hasInitializedSignatureRef = useRef(false);

  // Load signatures and templates
  useEffect(() => {
    const sigs = loadSignaturesFromStorage(state.accountId);
    setSignatures(sigs);
    const temps = loadTemplatesFromStorage(state.accountId);
    setTemplates(temps);

    // If new compose and no signature has been inserted yet, auto-insert default signature
    if (!hasInitializedSignatureRef.current && !state.bodyHtml && !state.activeSignatureId) {
      hasInitializedSignatureRef.current = true;
      const defSig = sigs.find((s) => s.isDefaultNew);
      if (defSig) {
        onUpdateState(state.id, {
          bodyHtml: `<p></p><br>${defSig.contentHtml}`,
          activeSignatureId: defSig.id,
        });
      }
    }
  }, [state.accountId, state.id, state.bodyHtml, state.activeSignatureId, onUpdateState]);

  // Click outside menus
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (scheduleMenuRef.current && !scheduleMenuRef.current.contains(event.target as Node)) {
        setShowScheduleMenu(false);
      }
      if (signatureMenuRef.current && !signatureMenuRef.current.contains(event.target as Node)) {
        setShowSignatureMenu(false);
      }
      if (templateMenuRef.current && !templateMenuRef.current.contains(event.target as Node)) {
        setShowTemplateMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Autosave debouncer to IMAP & LocalStorage
  const handleAutosave = useCallback(async () => {
    // Only save if there is some subject, recipient or body
    if (!state.subject.trim() && state.to.length === 0 && !state.bodyHtml.trim()) return;

    onUpdateState(state.id, { saveStatus: 'saving' });

    try {
      // 1. Save locally in localStorage for resilience
      const draftKey = `sketchmail_draft_${state.id}`;
      localStorage.setItem(draftKey, JSON.stringify(state));

      // 2. Debounced IMAP Draft Sync
      const formData = new FormData();
      formData.append('account', state.accountId.toString());
      formData.append('to', state.to.map((r) => r.email).join(', '));
      formData.append('subject', state.subject);
      formData.append('body', state.bodyHtml);
      if (state.cc.length > 0) formData.append('cc', state.cc.map((r) => r.email).join(', '));
      if (state.bcc.length > 0) formData.append('bcc', state.bcc.map((r) => r.email).join(', '));
      if (state.draftUid) formData.append('previousUid', state.draftUid.toString());

      state.attachments.forEach((att) => {
        formData.append('attachments', att.file);
      });

      const res = await fetch('/api/drafts', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (data.success) {
        onUpdateState(state.id, {
          saveStatus: 'saved',
          draftUid: data.data?.uid || state.draftUid,
          lastSaved: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
      } else {
        onUpdateState(state.id, { saveStatus: 'saved' }); // Local save succeeded
      }
    } catch {
      onUpdateState(state.id, { saveStatus: 'error' });
    }
  }, [state, onUpdateState]);

  useEffect(() => {
    const timer = setTimeout(() => {
      handleAutosave();
    }, 2500);
    return () => clearTimeout(timer);
  }, [state.to, state.cc, state.bcc, state.subject, state.bodyHtml, state.attachments.length, handleAutosave]);

  // Recipient changes
  const handleRecipientsChange = (type: 'to' | 'cc' | 'bcc', newRecipients: Recipient[]) => {
    onUpdateState(state.id, { [type]: newRecipients });
  };

  // Attachments
  const handleAddFiles = (files: FileList | File[]) => {
    const newItems: AttachmentItem[] = Array.from(files).map((file) => ({
      id: 'att-' + Math.random().toString(36).substring(2, 9),
      file,
      name: file.name,
      size: file.size,
      type: file.type || 'application/octet-stream',
    }));

    onUpdateState(state.id, {
      attachments: [...state.attachments, ...newItems],
    });
  };

  const handleRemoveAttachment = (attId: string) => {
    onUpdateState(state.id, {
      attachments: state.attachments.filter((a) => a.id !== attId),
    });
  };

  // Inline images
  const handleInsertInlineImage = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      if (base64 && editor) {
        editor.chain().focus().setImage({ src: base64, alt: file.name }).run();
      }
    };
    reader.readAsDataURL(file);
  };

  // Signatures
  const handleSelectSignature = (sig: EmailSignature | null) => {
    if (!editor) return;
    if (!sig) {
      // Remove signature
      onUpdateState(state.id, { activeSignatureId: undefined });
      setShowSignatureMenu(false);
      return;
    }

    editor.chain().focus().insertContent(`<br><div class="email-signature">${sig.contentHtml}</div>`).run();
    onUpdateState(state.id, { activeSignatureId: sig.id });
    setShowSignatureMenu(false);
  };

  // Templates
  const handleInsertTemplate = (template: EmailTemplate, mode: 'replace' | 'append') => {
    if (template.subject && (!state.subject.trim() || mode === 'replace')) {
      onUpdateState(state.id, { subject: template.subject });
    }

    if (editor) {
      if (mode === 'replace') {
        editor.commands.setContent(template.bodyHtml);
      } else {
        editor.chain().focus().insertContent(template.bodyHtml).run();
      }
      onUpdateState(state.id, { bodyHtml: editor.getHTML() });
    }
  };

  // Send handler with validation
  const handleSendClick = async () => {
    if (state.to.length === 0 && state.cc.length === 0 && state.bcc.length === 0) {
      alert('Please specify at least one recipient.');
      return;
    }

    const invalid = [...state.to, ...state.cc, ...state.bcc].find((r) => !r.isValid);
    if (invalid) {
      alert(`Invalid email address: ${invalid.email}. Please correct it.`);
      return;
    }

    if (!state.subject.trim()) {
      const confirmSend = window.confirm('Send this message without a subject?');
      if (!confirmSend) return;
    }

    setIsSending(true);
    try {
      await onSend(state);
    } finally {
      setIsSending(false);
    }
  };

  // Schedule send presets
  const handleSchedulePreset = (type: 'tomorrow_morning' | 'tomorrow_afternoon' | 'monday_morning') => {
    const now = new Date();
    const target = new Date();

    if (type === 'tomorrow_morning') {
      target.setDate(now.getDate() + 1);
      target.setHours(8, 0, 0, 0);
    } else if (type === 'tomorrow_afternoon') {
      target.setDate(now.getDate() + 1);
      target.setHours(13, 0, 0, 0);
    } else if (type === 'monday_morning') {
      const day = now.getDay();
      const daysUntilMonday = ((8 - day) % 7) || 7;
      target.setDate(now.getDate() + daysUntilMonday);
      target.setHours(8, 0, 0, 0);
    }

    if (onScheduleSend) {
      onScheduleSend(state, target);
    }
    setShowScheduleMenu(false);
  };

  // Minimized view: docked pill at bottom right
  if (state.isMinimized) {
    const rightOffset = 20 + index * 270;
    return (
      <div
        className="sketch-box compose-dock-minimized"
        style={{ right: `${rightOffset}px` }}
        onClick={() => onUpdateState(state.id, { isMinimized: false })}
      >
        <div className="minimized-title">
          <span>✏️ {state.subject.trim() || 'New Message'}</span>
        </div>
        <div className="minimized-actions">
          <button
            type="button"
            className="minimized-btn"
            title="Restore window"
            onClick={(e) => {
              e.stopPropagation();
              onUpdateState(state.id, { isMinimized: false });
            }}
          >
            🗖
          </button>
          <button
            type="button"
            className="minimized-btn"
            title="Close draft"
            onClick={(e) => {
              e.stopPropagation();
              onClose(state.id);
            }}
          >
            ✕
          </button>
        </div>
      </div>
    );
  }

  const rightOffset = state.isMaximized ? 0 : 20 + index * 30;

  return (
    <div
      className={`compose-window-root ${state.isMaximized ? 'maximized' : ''}`}
      style={!state.isMaximized ? { right: `${rightOffset}px` } : undefined}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingOver(true);
      }}
      onDragLeave={() => setIsDraggingOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingOver(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          handleAddFiles(e.dataTransfer.files);
        }
      }}
    >
      <div className="sketch-box compose-window-card">
        {/* Header Bar */}
        <div className="compose-header-bar">
          <div className="compose-header-title">
            <span>✏️ {state.subject.trim() || 'New Message'}</span>
          </div>

          <div className="compose-header-controls">
            {/* Minimize */}
            <button
              type="button"
              className="compose-header-btn"
              title="Minimize"
              onClick={() => onUpdateState(state.id, { isMinimized: true })}
            >
              _
            </button>
            {/* Maximize / Restore */}
            <button
              type="button"
              className="compose-header-btn"
              title={state.isMaximized ? 'Restore size' : 'Full screen'}
              onClick={() => onUpdateState(state.id, { isMaximized: !state.isMaximized })}
            >
              {state.isMaximized ? '🗗' : '🗖'}
            </button>
            {/* Close */}
            <button
              type="button"
              className="compose-header-btn close"
              title="Save & Close"
              onClick={() => onClose(state.id)}
            >
              ✕
            </button>
          </div>
        </div>

        {/* Drag and drop overlay */}
        {isDraggingOver && (
          <div className="compose-drag-overlay">
            <div className="drag-hint-box">
              <span>📎 Drop files to attach to email</span>
            </div>
          </div>
        )}

        {/* Fields Area */}
        <div className="compose-fields-area">
          {/* To field */}
          <RecipientInput
            label="To"
            recipients={state.to}
            onChange={(recipients) => handleRecipientsChange('to', recipients)}
            contacts={contacts}
            autoFocus={state.to.length === 0}
            rightAction={
              <div className="recipient-toggles">
                {!state.showCc && (
                  <button
                    type="button"
                    className="recipient-toggle-btn"
                    onClick={() => onUpdateState(state.id, { showCc: true })}
                  >
                    Cc
                  </button>
                )}
                {!state.showBcc && (
                  <button
                    type="button"
                    className="recipient-toggle-btn"
                    onClick={() => onUpdateState(state.id, { showBcc: true })}
                  >
                    Bcc
                  </button>
                )}
              </div>
            }
          />

          {/* Cc field */}
          {state.showCc && (
            <RecipientInput
              label="Cc"
              recipients={state.cc}
              onChange={(recipients) => handleRecipientsChange('cc', recipients)}
              contacts={contacts}
              rightAction={
                <button
                  type="button"
                  className="recipient-hide-btn"
                  onClick={() => onUpdateState(state.id, { showCc: false, cc: [] })}
                  title="Remove Cc"
                >
                  ✕
                </button>
              }
            />
          )}

          {/* Bcc field */}
          {state.showBcc && (
            <RecipientInput
              label="Bcc"
              recipients={state.bcc}
              onChange={(recipients) => handleRecipientsChange('bcc', recipients)}
              contacts={contacts}
              rightAction={
                <button
                  type="button"
                  className="recipient-hide-btn"
                  onClick={() => onUpdateState(state.id, { showBcc: false, bcc: [] })}
                  title="Remove Bcc"
                >
                  ✕
                </button>
              }
            />
          )}

          {/* Subject Field */}
          <div className="compose-subject-row">
            <input
              type="text"
              className="compose-subject-input"
              placeholder="Subject"
              value={state.subject}
              onChange={(e) => onUpdateState(state.id, { subject: e.target.value })}
            />
          </div>
        </div>

        {/* Rich Text Editor Body */}
        <div className="compose-editor-body">
          <RichTextEditor
            initialContent={state.bodyHtml}
            onChange={(html) => onUpdateState(state.id, { bodyHtml: html })}
            onSendShortcut={handleSendClick}
            onEditorReady={(ed) => setEditor(ed)}
          />

          {/* Attachment list previews */}
          <AttachmentList
            attachments={state.attachments}
            onRemove={handleRemoveAttachment}
          />
        </div>

        {/* Formatting Toolbar (expandable via 'A' button) */}
        {state.showFormatting && (
          <FormattingToolbar
            editor={editor}
            onOpenLinkModal={() => setIsLinkModalOpen(true)}
          />
        )}

        {/* Bottom Action Footer */}
        <div className="compose-footer-bar">
          <div className="footer-left-actions">
            {/* Split Send Button */}
            <div className="send-split-btn-group">
              <button
                type="button"
                className="btn-sketch primary send-main-btn"
                onClick={handleSendClick}
                disabled={isSending}
              >
                {isSending ? (
                  <>
                    <div className="loading-spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />
                    <span>Sending...</span>
                  </>
                ) : (
                  <>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                      <line x1="22" y1="2" x2="11" y2="13" />
                      <polygon points="22,2 15,22 11,13 2,9" />
                    </svg>
                    <span>Send</span>
                  </>
                )}
              </button>
              <button
                type="button"
                className="btn-sketch primary send-dropdown-btn"
                title="More send options"
                onClick={() => setShowScheduleMenu(!showScheduleMenu)}
              >
                ▼
              </button>

              {/* Schedule send menu */}
              {showScheduleMenu && (
                <div className="sketch-box schedule-menu-popover" ref={scheduleMenuRef}>
                  <div className="schedule-menu-header">Schedule Send</div>
                  <button
                    type="button"
                    className="schedule-menu-item"
                    onClick={() => handleSchedulePreset('tomorrow_morning')}
                  >
                    🌅 Tomorrow morning (8:00 AM)
                  </button>
                  <button
                    type="button"
                    className="schedule-menu-item"
                    onClick={() => handleSchedulePreset('tomorrow_afternoon')}
                  >
                    ☀️ Tomorrow afternoon (1:00 PM)
                  </button>
                  <button
                    type="button"
                    className="schedule-menu-item"
                    onClick={() => handleSchedulePreset('monday_morning')}
                  >
                    📅 Monday morning (8:00 AM)
                  </button>
                </div>
              )}
            </div>

            {/* Formatting Toggle Button (A) */}
            <button
              type="button"
              className={`compose-action-btn ${state.showFormatting ? 'active' : ''}`}
              title="Formatting options"
              onClick={() => onUpdateState(state.id, { showFormatting: !state.showFormatting })}
            >
              <span style={{ fontWeight: 'bold', textDecoration: 'underline' }}>A</span>
            </button>

            {/* Attach File Button */}
            <button
              type="button"
              className="compose-action-btn"
              title="Attach files"
              onClick={() => fileInputRef.current?.click()}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
              </svg>
            </button>
            <input
              type="file"
              ref={fileInputRef}
              multiple
              style={{ display: 'none' }}
              onChange={(e) => {
                if (e.target.files) handleAddFiles(e.target.files);
                e.target.value = '';
              }}
            />

            {/* Insert Link Button */}
            <button
              type="button"
              className="compose-action-btn"
              title="Insert link (Ctrl+K)"
              onClick={() => setIsLinkModalOpen(true)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
              </svg>
            </button>

            {/* Insert Emoji */}
            <EmojiPicker editor={editor} />

            {/* Insert Inline Image Button */}
            <button
              type="button"
              className="compose-action-btn"
              title="Insert photo"
              onClick={() => imageInputRef.current?.click()}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </svg>
            </button>
            <input
              type="file"
              ref={imageInputRef}
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleInsertInlineImage(e.target.files[0]);
                }
                e.target.value = '';
              }}
            />

            {/* Insert Table */}
            <TableMenu editor={editor} />

            {/* Insert / Manage Templates Menu */}
            <div className="template-dropdown-wrapper" ref={templateMenuRef} style={{ position: 'relative' }}>
              <button
                type="button"
                className={`compose-action-btn ${showTemplateMenu ? 'active' : ''}`}
                title="Templates"
                onClick={() => setShowTemplateMenu(!showTemplateMenu)}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                </svg>
              </button>

              {showTemplateMenu && (
                <div className="sketch-box compose-menu-popover">
                  <div className="menu-popover-header">Email Templates</div>
                  {templates.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className="menu-popover-item"
                      onClick={() => {
                        handleInsertTemplate(t, 'append');
                        setShowTemplateMenu(false);
                      }}
                    >
                      📄 {t.title}
                    </button>
                  ))}
                  <hr style={{ border: 'none', borderTop: '1px dashed var(--paper-grid)', margin: '4px 0' }} />
                  <button
                    type="button"
                    className="menu-popover-item"
                    onClick={() => {
                      setShowTemplateMenu(false);
                      setIsTemplateModalOpen(true);
                    }}
                  >
                    ⚙️ Manage Templates...
                  </button>
                </div>
              )}
            </div>

            {/* Insert / Manage Signatures Menu */}
            <div className="signature-dropdown-wrapper" ref={signatureMenuRef} style={{ position: 'relative' }}>
              <button
                type="button"
                className={`compose-action-btn ${showSignatureMenu ? 'active' : ''}`}
                title="Insert Signature"
                onClick={() => setShowSignatureMenu(!showSignatureMenu)}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M12 19l7-7 3 3-7 7-3-3z" />
                  <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
                  <path d="M2 2l7.586 7.586" />
                  <circle cx="11" cy="11" r="2" />
                </svg>
              </button>

              {showSignatureMenu && (
                <div className="sketch-box compose-menu-popover">
                  <div className="menu-popover-header">Select Signature</div>
                  <button
                    type="button"
                    className="menu-popover-item"
                    onClick={() => handleSelectSignature(null)}
                  >
                    No Signature
                  </button>
                  {signatures.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={`menu-popover-item ${state.activeSignatureId === s.id ? 'active' : ''}`}
                      onClick={() => handleSelectSignature(s)}
                    >
                      ✍️ {s.name}
                    </button>
                  ))}
                  <hr style={{ border: 'none', borderTop: '1px dashed var(--paper-grid)', margin: '4px 0' }} />
                  <button
                    type="button"
                    className="menu-popover-item"
                    onClick={() => {
                      setShowSignatureMenu(false);
                      setIsSignatureModalOpen(true);
                    }}
                  >
                    ⚙️ Manage Signatures...
                  </button>
                </div>
              )}
            </div>

            {/* AI Writing Assistant */}
            <AiAssistantPopover editor={editor} />
          </div>

          <div className="footer-right-actions">
            {/* Draft Autosave Status */}
            <div className="draft-autosave-indicator" title={state.lastSaved ? `Last saved at ${state.lastSaved}` : ''}>
              {state.saveStatus === 'saving' && (
                <span className="saving-text">
                  <span className="mini-spin">⏳</span> Saving...
                </span>
              )}
              {state.saveStatus === 'saved' && (
                <span className="saved-text">
                  ✓ Draft saved {state.lastSaved ? state.lastSaved : ''}
                </span>
              )}
              {state.saveStatus === 'error' && (
                <span className="error-text">⚠️ Save failed</span>
              )}
            </div>

            {/* Discard Draft Button */}
            <button
              type="button"
              className="compose-action-btn danger"
              title="Discard draft"
              onClick={() => onDiscard(state.id)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <polyline points="3,6 5,6 21,6" />
                <path d="M19,6v14a2,2,0,0,1-2,2H7a2,2,0,0,1-2-2V6m3,0V4a2,2,0,0,1,2-2h4a2,2,0,0,1,2,2V6" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Submodals */}
      <LinkModal
        editor={editor}
        isOpen={isLinkModalOpen}
        onClose={() => setIsLinkModalOpen(false)}
      />

      <SignatureManagerModal
        accountId={state.accountId}
        isOpen={isSignatureModalOpen}
        onClose={() => setIsSignatureModalOpen(false)}
        signatures={signatures}
        onSaveSignatures={(newSigs) => setSignatures(newSigs)}
      />

      <TemplateManagerModal
        accountId={state.accountId}
        isOpen={isTemplateModalOpen}
        onClose={() => setIsTemplateModalOpen(false)}
        templates={templates}
        onSaveTemplates={(newTemps) => setTemplates(newTemps)}
        onInsertTemplate={handleInsertTemplate}
        initialNewTemplate={
          state.bodyHtml.trim() ? { subject: state.subject, bodyHtml: state.bodyHtml } : undefined
        }
      />
    </div>
  );
}
