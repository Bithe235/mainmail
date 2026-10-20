'use client';

import { EmailMessage } from '@/types/email';

interface EmailListProps {
  emails: EmailMessage[];
  loading: boolean;
  activeFolder: string;
  selectedUid?: number;
  onSelect: (email: EmailMessage) => void;
  width?: number;
  onToggleRead?: (uid: number, targetSeen: boolean) => void;
  onMarkAllRead?: () => void;
  markingAllRead?: boolean;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } else if (diffDays === 1) {
    return 'Yesterday';
  } else if (diffDays < 7) {
    return date.toLocaleDateString([], { weekday: 'short' });
  } else {
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }
}

const folderTitles: Record<string, string> = {
  inbox: '✉ Inbox',
  sent: '✈ Sent',
  drafts: '📝 Drafts',
  trash: '🗑 Trash',
  spam: '⚠ Spam',
};

export default function EmailList({
  emails,
  loading,
  activeFolder,
  selectedUid,
  onSelect,
  width,
  onToggleRead,
  onMarkAllRead,
  markingAllRead = false,
}: EmailListProps) {
  const unreadCount = emails.filter((e) => !e.seen).length;

  return (
    <div
      className="email-list"
      style={width !== undefined ? { width, minWidth: width, maxWidth: width } : undefined}
    >
      <div className="email-list-header">
        <div className="folder-title">
          <span>{folderTitles[activeFolder] || activeFolder}</span>
        </div>
        <div className="email-list-header-right">
          <span className="email-count">{emails.length} msgs</span>
          {onMarkAllRead && (
            <button
              type="button"
              className={`btn-sketch-sm mark-all-read-btn ${unreadCount > 0 ? 'has-unread' : 'all-read'}`}
              onClick={onMarkAllRead}
              disabled={unreadCount === 0 || markingAllRead || loading}
              title={
                unreadCount > 0
                  ? `Mark ${unreadCount} unread email${unreadCount > 1 ? 's' : ''} as read`
                  : 'All emails in this folder are marked as read'
              }
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                width="14"
                height="14"
              >
                <polyline points="20 6 9 17 4 12" />
                <polyline points="23 10 12 21 10 19" />
              </svg>
              <span>{markingAllRead ? 'Marking...' : unreadCount > 0 ? `Read All (${unreadCount})` : 'All Read'}</span>
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="loading">
          <div className="loading-spinner" />
          <span>Loading emails...</span>
        </div>
      ) : emails.length === 0 ? (
        <div className="empty-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round">
            <rect x="2" y="4" width="20" height="16" rx="2" strokeWidth="1.5" />
            <path d="M2 7l10 7 10-7" strokeWidth="1.5" />
          </svg>
          <span>No emails here</span>
          <span style={{ fontSize: 16, opacity: 0.6 }}>This folder is empty ✏️</span>
        </div>
      ) : (
        emails.map((email) => {
          const sender = activeFolder === 'sent'
            ? (email.to[0]?.name || email.to[0]?.address || 'Unknown')
            : (email.from[0]?.name || email.from[0]?.address || 'Unknown');

          return (
            <div
              key={email.uid}
              className={`email-item ${!email.seen ? 'unread' : ''} ${email.uid === selectedUid ? 'active' : ''}`}
              onClick={() => onSelect(email)}
            >
              <div className="email-sender">
                {!email.seen && (
                  <span
                    className="unread-badge-dot"
                    title="Unread email (Click to mark as read)"
                    onClick={(e) => {
                      if (onToggleRead) {
                        e.stopPropagation();
                        onToggleRead(email.uid, true);
                      }
                    }}
                  />
                )}
                <span className="sender-text">{activeFolder === 'sent' ? `To: ${sender}` : sender}</span>
              </div>
              <div className="email-subject">{email.subject}</div>
              <div className="email-meta">
                <span className="email-snippet">{email.snippet}</span>
                <span className="email-date">{formatDate(email.date)}</span>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
