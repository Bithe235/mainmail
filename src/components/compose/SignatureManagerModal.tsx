'use client';

import React, { useState } from 'react';
import { EmailSignature } from '@/types/compose';

interface SignatureManagerModalProps {
  accountId: number;
  isOpen: boolean;
  onClose: () => void;
  signatures: EmailSignature[];
  onSaveSignatures: (signatures: EmailSignature[]) => void;
}

export function loadSignaturesFromStorage(accountId: number): EmailSignature[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(`sketchmail_signatures_acc_${accountId}`);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load signatures:', e);
  }
  return [
    {
      id: 'default-1',
      name: 'Default Personal',
      contentHtml: `<p>--<br><strong>Best regards,</strong><br><em>SketchMail User</em></p>`,
      isDefaultNew: true,
      isDefaultReply: true,
    },
  ];
}

export function saveSignaturesToStorage(accountId: number, signatures: EmailSignature[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`sketchmail_signatures_acc_${accountId}`, JSON.stringify(signatures));
  } catch (e) {
    console.error('Failed to save signatures:', e);
  }
}

export default function SignatureManagerModal({
  accountId,
  isOpen,
  onClose,
  signatures,
  onSaveSignatures,
}: SignatureManagerModalProps) {
  if (!isOpen) return null;

  return (
    <SignatureManagerModalInner
      accountId={accountId}
      onClose={onClose}
      initialSignatures={signatures}
      onSaveSignatures={onSaveSignatures}
    />
  );
}

function SignatureManagerModalInner({
  accountId,
  onClose,
  initialSignatures,
  onSaveSignatures,
}: {
  accountId: number;
  onClose: () => void;
  initialSignatures: EmailSignature[];
  onSaveSignatures: (signatures: EmailSignature[]) => void;
}) {
  const [list, setList] = useState<EmailSignature[]>(initialSignatures);
  const [selectedId, setSelectedId] = useState<string | null>(initialSignatures[0]?.id || null);

  const selectedSignature = list.find((s) => s.id === selectedId) || null;

  const handleAddNew = () => {
    const newSig: EmailSignature = {
      id: 'sig-' + Date.now(),
      name: 'New Signature ' + (list.length + 1),
      contentHtml: '<p>--<br>Your Name<br>Title / Company</p>',
      isDefaultNew: list.length === 0,
      isDefaultReply: list.length === 0,
    };
    const updated = [...list, newSig];
    setList(updated);
    setSelectedId(newSig.id);
  };

  const handleDelete = (id: string) => {
    const updated = list.filter((s) => s.id !== id);
    setList(updated);
    if (selectedId === id) {
      setSelectedId(updated[0]?.id || null);
    }
  };

  const handleUpdateCurrent = (updates: Partial<EmailSignature>) => {
    if (!selectedId) return;
    setList((prev) =>
      prev.map((s) => {
        if (s.id === selectedId) {
          return { ...s, ...updates };
        }
        if (updates.isDefaultNew && s.isDefaultNew) {
          return { ...s, isDefaultNew: false };
        }
        if (updates.isDefaultReply && s.isDefaultReply) {
          return { ...s, isDefaultReply: false };
        }
        return s;
      })
    );
  };

  const handleApplyChanges = () => {
    onSaveSignatures(list);
    saveSignaturesToStorage(accountId, list);
    onClose();
  };

  return (
    <div className="compose-submodal-overlay" onClick={onClose}>
      <div className="sketch-box compose-submodal signature-modal" onClick={(e) => e.stopPropagation()}>
        <div className="submodal-header">
          <span>✍️ Manage Email Signatures</span>
          <button type="button" className="submodal-close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="signature-modal-body">
          {/* Signatures List Sidebar */}
          <div className="signature-list-panel">
            <div className="signature-list-actions">
              <button type="button" className="btn-sketch" onClick={handleAddNew}>
                ➕ Create New
              </button>
            </div>
            <div className="signature-items-list">
              {list.map((sig) => (
                <div
                  key={sig.id}
                  className={`signature-item-row ${sig.id === selectedId ? 'active' : ''}`}
                  onClick={() => setSelectedId(sig.id)}
                >
                  <span className="sig-name">{sig.name}</span>
                  {sig.isDefaultNew && <span className="sig-badge" title="Default for new emails">New</span>}
                  {sig.isDefaultReply && <span className="sig-badge" title="Default for replies">Reply</span>}
                  <button
                    type="button"
                    className="sig-delete-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(sig.id);
                    }}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Signature Editor Area */}
          <div className="signature-editor-panel">
            {selectedSignature ? (
              <SignatureEditorItem
                key={selectedSignature.id}
                signature={selectedSignature}
                onChange={handleUpdateCurrent}
              />
            ) : (
              <div className="empty-signature-hint">
                Select a signature or click Create New.
              </div>
            )}
          </div>
        </div>

        <div className="submodal-footer">
          <button type="button" className="btn-sketch" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn-sketch primary" onClick={handleApplyChanges}>
            Save Signatures
          </button>
        </div>
      </div>
    </div>
  );
}

function SignatureEditorItem({
  signature,
  onChange,
}: {
  signature: EmailSignature;
  onChange: (updates: Partial<EmailSignature>) => void;
}) {
  return (
    <>
      <div className="submodal-field">
        <label>Signature Name</label>
        <input
          type="text"
          className="sketch-input"
          value={signature.name}
          onChange={(e) => onChange({ name: e.target.value })}
        />
      </div>

      <div className="submodal-field" style={{ flex: 1 }}>
        <label>Signature Content (HTML / Text)</label>
        <textarea
          className="sketch-input signature-textarea"
          value={signature.contentHtml}
          onChange={(e) => onChange({ contentHtml: e.target.value })}
          placeholder="<p>--<br>Your Name<br>Company & Title</p>"
        />
      </div>

      <div className="signature-defaults-row">
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={signature.isDefaultNew}
            onChange={(e) => onChange({ isDefaultNew: e.target.checked })}
          />
          <span>Default for new emails</span>
        </label>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={signature.isDefaultReply}
            onChange={(e) => onChange({ isDefaultReply: e.target.checked })}
          />
          <span>Default for replies & forwards</span>
        </label>
      </div>

      <div className="signature-preview-box">
        <div className="preview-label">Live Preview:</div>
        <div
          className="preview-content"
          dangerouslySetInnerHTML={{ __html: signature.contentHtml }}
        />
      </div>
    </>
  );
}

