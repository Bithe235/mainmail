'use client';

import { EmailMessage } from '@/types/email';

interface EmailViewerProps {
  email: EmailMessage | null;
  loading: boolean;
  onDelete: (uid: number) => void;
  onReply: (email: EmailMessage) => void;
  onForward: (email: EmailMessage) => void;
  onToggleRead?: (uid: number, targetSeen: boolean) => void;
}

function formatFullDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString([], {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getAvatarColor(email: string): string {
  const colors = ['#2b5ea7', '#c23b22', '#3a7d44', '#8b5cf6', '#d97706', '#0891b2', '#be185d'];
  let hash = 0;
  for (let i = 0; i < email.length; i++) {
    hash = email.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

export default function EmailViewer({ email, loading, onDelete, onReply, onForward, onToggleRead }: EmailViewerProps) {
  if (loading) {
    return (
      <div className="email-viewer">
        <div className="loading">
          <div className="loading-spinner" />
          <span>Loading email...</span>
        </div>
      </div>
    );
  }

  if (!email) {
    return (
      <div className="email-viewer">
        <div className="email-viewer-empty">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round">
            <rect x="2" y="4" width="20" height="16" rx="2" strokeWidth="1" />
            <path d="M2 7l10 7 10-7" strokeWidth="1" />
            <circle cx="12" cy="14" r="2" strokeWidth="1" />
          </svg>
          <span>Select an email to read</span>
          <span style={{ fontSize: 16, opacity: 0.5 }}>Click on an email from the list ✏️</span>
        </div>
      </div>
    );
  }

  const fromName = email.from[0]?.name || email.from[0]?.address || 'Unknown';
  const fromEmail = email.from[0]?.address || '';
  const initial = fromName.charAt(0).toUpperCase();

  return (
    <div className="email-viewer">
      <div className="email-detail">
        <h1 className="email-detail-subject">{email.subject}</h1>

        <div className="email-detail-actions">
          <button className="btn-sketch primary" onClick={() => onReply(email)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <polyline points="9,17 4,12 9,7" />
              <path d="M20 18v-2a4 4 0 0 0-4-4H4" />
            </svg>
            Reply
          </button>
          <button className="btn-sketch" onClick={() => onForward(email)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <polyline points="15,17 20,12 15,7" />
              <path d="M4 18v-2a4 4 0 0 1 4-4h12" />
            </svg>
            Forward
          </button>
          {onToggleRead && (
            <button
              className="btn-sketch"
              onClick={() => onToggleRead(email.uid, !email.seen)}
              title={email.seen ? 'Mark as unread' : 'Mark as read'}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                {email.seen ? (
                  <>
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                    <polyline points="22,6 12,13 2,6" />
                  </>
                ) : (
                  <>
                    <path d="M22 13V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12c0 1.1.9 2 2 2h9" />
                    <polyline points="22,6 12,13 2,6" />
                    <polyline points="16,19 19,22 23,17" />
                  </>
                )}
              </svg>
              {email.seen ? 'Mark unread' : 'Mark read'}
            </button>
          )}
          <button className="btn-sketch danger" onClick={() => onDelete(email.uid)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <polyline points="3,6 5,6 21,6" />
              <path d="M19,6v14a2,2,0,0,1-2,2H7a2,2,0,0,1-2-2V6m3,0V4a2,2,0,0,1,2-2h4a2,2,0,0,1,2,2V6" />
            </svg>
            Delete
          </button>
        </div>

        <div className="email-detail-header">
          <div
            className="email-detail-avatar"
            style={{ background: getAvatarColor(fromEmail) }}
          >
            {initial}
          </div>
          <div className="email-detail-from">
            <div className="email-detail-from-name">{fromName}</div>
            <div className="email-detail-from-email">&lt;{fromEmail}&gt;</div>
            {email.to.length > 0 && (
              <div className="email-detail-from-email" style={{ marginTop: 2 }}>
                To: {email.to.map((t) => t.name || t.address).join(', ')}
              </div>
            )}
          </div>
          <div className="email-detail-date">{formatFullDate(email.date)}</div>
        </div>

        {email.bodyHtml ? (
          <div
            className="email-detail-body-html"
            dangerouslySetInnerHTML={{ __html: email.bodyHtml }}
          />
        ) : (
          <div className="email-detail-body">{email.body || email.snippet || '(No content)'}</div>
        )}
      </div>
    </div>
  );
}
