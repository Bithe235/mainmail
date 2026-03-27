'use client';

import { useState } from 'react';

interface ComposeModalProps {
  onClose: () => void;
  onSend: (to: string, subject: string, body: string, cc?: string, attachments?: File[]) => Promise<void>;
  replyTo?: string;
  replySubject?: string;
}

export default function ComposeModal({ onClose, onSend, replyTo, replySubject }: ComposeModalProps) {
  const [to, setTo] = useState(replyTo || '');
  const [cc, setCc] = useState('');
  const [subject, setSubject] = useState(replySubject || '');
  const [body, setBody] = useState('');
  const [attachments, setAttachments] = useState<File[]>([]);
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    if (!to.trim() || !subject.trim()) return;
    setSending(true);
    try {
      await onSend(to, subject, body, cc || undefined, attachments);
    } finally {
      setSending(false);
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="compose-overlay" onClick={onClose}>
      <div className="compose-modal" onClick={e => e.stopPropagation()}>
        <div className="compose-header">
          <span>✏️ New Message</span>
          <button className="compose-close" onClick={onClose}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="compose-body">
          <div className="compose-field">
            <label>To</label>
            <input
              type="email"
              value={to}
              onChange={e => setTo(e.target.value)}
              placeholder="recipient@example.com"
              autoFocus={!replyTo}
            />
          </div>
          <div className="compose-field">
            <label>Cc</label>
            <input
              type="email"
              value={cc}
              onChange={e => setCc(e.target.value)}
              placeholder="cc@example.com"
            />
          </div>
          <div className="compose-field">
            <label>Subject</label>
            <input
              type="text"
              value={subject}
              onChange={e => setSubject(e.target.value)}
              placeholder="What's this about?"
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, position: 'relative' }}>
            <textarea
              className="compose-textarea"
              value={body}
              onChange={e => setBody(e.target.value)}
              placeholder="Write your message here..."
              autoFocus={!!replyTo}
            />
            {attachments.length > 0 && (
              <div style={{ padding: '8px 16px', borderTop: '1px dashed var(--paper-grid)', display: 'flex', flexWrap: 'wrap', gap: '8px', background: 'var(--paper-dark)' }}>
                {attachments.map((file, idx) => (
                  <div key={idx} style={{ 
                    display: 'flex', alignItems: 'center', gap: '4px', 
                    background: 'var(--paper)', border: '1px solid var(--pencil)', 
                    borderRadius: '4px 8px', padding: '4px 8px', fontSize: '13px', 
                    fontFamily: 'var(--font-sketch)', color: 'var(--ink)'
                  }}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" width="14" height="14">
                      <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                    </svg>
                    <span style={{ maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{file.name}</span>
                    <button type="button" onClick={() => removeAttachment(idx)} style={{ background: 'none', border: 'none', color: 'var(--red-ink)', cursor: 'pointer', marginLeft: '4px' }}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" width="14" height="14">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="compose-footer" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: '8px' }}>
            <label className="btn-sketch" style={{ margin: 0, cursor: 'pointer' }}>
              <input 
                type="file" 
                multiple 
                style={{ display: 'none' }} 
                onChange={e => {
                  if (e.target.files) {
                    setAttachments(prev => [...prev, ...Array.from(e.target.files as FileList)]);
                  }
                  e.target.value = '';
                }} 
              />
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
              </svg>
              Attach
            </label>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="btn-sketch" onClick={onClose}>
              Discard
            </button>
            <button
              className="btn-sketch primary"
              onClick={handleSend}
              disabled={sending || !to.trim() || !subject.trim()}
            >
              {sending ? (
                <>
                  <div className="loading-spinner" style={{ width: 18, height: 18, borderWidth: 2 }} />
                  Sending...
                </>
              ) : (
                <>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <line x1="22" y1="2" x2="11" y2="13" />
                    <polygon points="22,2 15,22 11,13 2,9" />
                  </svg>
                  Send
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
