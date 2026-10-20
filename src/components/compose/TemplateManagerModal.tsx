'use client';

import React, { useState } from 'react';
import { EmailTemplate } from '@/types/compose';

interface TemplateManagerModalProps {
  accountId: number;
  isOpen: boolean;
  onClose: () => void;
  templates: EmailTemplate[];
  onSaveTemplates: (templates: EmailTemplate[]) => void;
  onInsertTemplate?: (template: EmailTemplate, mode: 'replace' | 'append') => void;
  initialNewTemplate?: { subject: string; bodyHtml: string };
}

export function loadTemplatesFromStorage(accountId: number): EmailTemplate[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(`sketchmail_templates_acc_${accountId}`);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load templates:', e);
  }
  return [
    {
      id: 'template-welcome',
      title: 'Welcome & Introduction',
      subject: 'Welcome to our platform!',
      bodyHtml: '<p>Hi there,</p><p>Thank you for reaching out. We are delighted to connect with you!</p><p>Please let us know if you have any questions or if there is anything we can assist you with.</p><p>Best regards,</p>',
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'template-meeting',
      title: 'Quick Meeting Follow-up',
      subject: 'Follow-up on our meeting',
      bodyHtml: '<p>Hi team,</p><p>Thanks for your time today. Here is a quick summary of our discussion points and next steps:</p><ul><li>Action item 1</li><li>Action item 2</li></ul><p>Looking forward to our next sync!</p>',
      updatedAt: new Date().toISOString(),
    },
  ];
}

export function saveTemplatesToStorage(accountId: number, templates: EmailTemplate[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`sketchmail_templates_acc_${accountId}`, JSON.stringify(templates));
  } catch (e) {
    console.error('Failed to save templates:', e);
  }
}

export default function TemplateManagerModal({
  accountId,
  isOpen,
  onClose,
  templates,
  onSaveTemplates,
  onInsertTemplate,
  initialNewTemplate,
}: TemplateManagerModalProps) {
  if (!isOpen) return null;

  return (
    <TemplateManagerModalInner
      accountId={accountId}
      onClose={onClose}
      initialTemplates={templates}
      onSaveTemplates={onSaveTemplates}
      onInsertTemplate={onInsertTemplate}
      initialNewTemplate={initialNewTemplate}
    />
  );
}

function TemplateManagerModalInner({
  accountId,
  onClose,
  initialTemplates,
  onSaveTemplates,
  onInsertTemplate,
  initialNewTemplate,
}: {
  accountId: number;
  onClose: () => void;
  initialTemplates: EmailTemplate[];
  onSaveTemplates: (templates: EmailTemplate[]) => void;
  onInsertTemplate?: (template: EmailTemplate, mode: 'replace' | 'append') => void;
  initialNewTemplate?: { subject: string; bodyHtml: string };
}) {
  const [list, setList] = useState<EmailTemplate[]>(() => {
    if (initialNewTemplate) {
      const newTemp: EmailTemplate = {
        id: 'temp-' + Date.now(),
        title: initialNewTemplate.subject ? `Template: ${initialNewTemplate.subject.slice(0, 20)}` : 'Draft as Template',
        subject: initialNewTemplate.subject,
        bodyHtml: initialNewTemplate.bodyHtml,
        updatedAt: new Date().toISOString(),
      };
      return [newTemp, ...initialTemplates];
    }
    return initialTemplates;
  });

  const [selectedId, setSelectedId] = useState<string | null>(() => list[0]?.id || null);
  const [insertMode, setInsertMode] = useState<'append' | 'replace'>('append');

  const selectedTemplate = list.find((t) => t.id === selectedId) || null;

  const handleAddNew = () => {
    const newTemp: EmailTemplate = {
      id: 'temp-' + Date.now(),
      title: 'New Template ' + (list.length + 1),
      subject: '',
      bodyHtml: '<p>Template content here...</p>',
      updatedAt: new Date().toISOString(),
    };
    const updated = [newTemp, ...list];
    setList(updated);
    setSelectedId(newTemp.id);
  };

  const handleDelete = (id: string) => {
    const updated = list.filter((t) => t.id !== id);
    setList(updated);
    if (selectedId === id) {
      setSelectedId(updated[0]?.id || null);
    }
  };

  const handleUpdateCurrent = (updates: Partial<EmailTemplate>) => {
    if (!selectedId) return;
    setList((prev) =>
      prev.map((t) => (t.id === selectedId ? { ...t, ...updates, updatedAt: new Date().toISOString() } : t))
    );
  };

  const handleSave = () => {
    onSaveTemplates(list);
    saveTemplatesToStorage(accountId, list);
    onClose();
  };

  const handleInsert = () => {
    if (selectedTemplate && onInsertTemplate) {
      onInsertTemplate(selectedTemplate, insertMode);
      onClose();
    }
  };

  return (
    <div className="compose-submodal-overlay" onClick={onClose}>
      <div className="sketch-box compose-submodal template-modal" onClick={(e) => e.stopPropagation()}>
        <div className="submodal-header">
          <span>📋 Reusable Email Templates</span>
          <button type="button" className="submodal-close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="template-modal-body">
          {/* Templates list */}
          <div className="template-list-panel">
            <div className="template-list-actions">
              <button type="button" className="btn-sketch" onClick={handleAddNew}>
                ➕ New Template
              </button>
            </div>
            <div className="template-items-list">
              {list.map((temp) => (
                <div
                  key={temp.id}
                  className={`template-item-row ${temp.id === selectedId ? 'active' : ''}`}
                  onClick={() => setSelectedId(temp.id)}
                >
                  <div className="temp-item-details">
                    <span className="temp-title">{temp.title}</span>
                    <span className="temp-subject">{temp.subject || '(No subject)'}</span>
                  </div>
                  <button
                    type="button"
                    className="temp-delete-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(temp.id);
                    }}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Template editor */}
          <div className="template-editor-panel">
            {selectedTemplate ? (
              <TemplateEditorItem
                key={selectedTemplate.id}
                template={selectedTemplate}
                onChange={handleUpdateCurrent}
              />
            ) : (
              <div className="empty-signature-hint">
                Select or create a template.
              </div>
            )}
          </div>
        </div>

        <div className="submodal-footer" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {onInsertTemplate && selectedTemplate && (
              <>
                <span style={{ fontSize: 14, fontFamily: 'var(--font-sketch)' }}>Insert action:</span>
                <label className="checkbox-label" style={{ fontSize: 13 }}>
                  <input
                    type="radio"
                    name="insertMode"
                    value="append"
                    checked={insertMode === 'append'}
                    onChange={() => setInsertMode('append')}
                  />
                  <span>Append to draft</span>
                </label>
                <label className="checkbox-label" style={{ fontSize: 13 }}>
                  <input
                    type="radio"
                    name="insertMode"
                    value="replace"
                    checked={insertMode === 'replace'}
                    onChange={() => setInsertMode('replace')}
                  />
                  <span>Replace draft content</span>
                </label>
              </>
            )}
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn-sketch" onClick={onClose}>
              Close
            </button>
            <button type="button" className="btn-sketch" onClick={handleSave}>
              Save Changes
            </button>
            {onInsertTemplate && selectedTemplate && (
              <button type="button" className="btn-sketch primary" onClick={handleInsert}>
                Insert Template
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function TemplateEditorItem({
  template,
  onChange,
}: {
  template: EmailTemplate;
  onChange: (updates: Partial<EmailTemplate>) => void;
}) {
  return (
    <>
      <div className="submodal-field">
        <label>Template Title (For your reference)</label>
        <input
          type="text"
          className="sketch-input"
          value={template.title}
          onChange={(e) => onChange({ title: e.target.value })}
        />
      </div>

      <div className="submodal-field">
        <label>Default Subject Line</label>
        <input
          type="text"
          className="sketch-input"
          value={template.subject}
          onChange={(e) => onChange({ subject: e.target.value })}
          placeholder="Subject line for this template"
        />
      </div>

      <div className="submodal-field" style={{ flex: 1 }}>
        <label>Template Body (Rich Text / HTML)</label>
        <textarea
          className="sketch-input template-textarea"
          value={template.bodyHtml}
          onChange={(e) => onChange({ bodyHtml: e.target.value })}
        />
      </div>

      <div className="template-preview-box">
        <div className="preview-label">Live Preview:</div>
        <div
          className="preview-content"
          dangerouslySetInnerHTML={{ __html: template.bodyHtml }}
        />
      </div>
    </>
  );
}

