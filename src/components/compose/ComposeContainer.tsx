'use client';

import React, { useState, useEffect, useRef } from 'react';
import { ComposeWindowState } from '@/types/compose';
import ComposeWindow from './ComposeWindow';

interface ComposeContainerProps {
  sessions: ComposeWindowState[];
  onUpdateSession: (id: string, updates: Partial<ComposeWindowState>) => void;
  onCloseSession: (id: string) => void;
  onSessionSent?: () => void;
  showToast: (msg: string, type: 'success' | 'error') => void;
  contacts?: { name: string; address: string }[];
}

export default function ComposeContainer({
  sessions,
  onUpdateSession,
  onCloseSession,
  onSessionSent,
  showToast,
  contacts = [],
}: ComposeContainerProps) {
  const [undoSend, setUndoSend] = useState<{
    id: string;
    draft: ComposeWindowState;
    secondsLeft: number;
  } | null>(null);

  const undoTimerRef = useRef<NodeJS.Timeout | null>(null);
  const undoDraftRef = useRef<ComposeWindowState | null>(null);

  // Clear timers on unmount
  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearInterval(undoTimerRef.current);
    };
  }, []);

  const executeSend = async (draft: ComposeWindowState) => {
    try {
      const formData = new FormData();
      formData.append('account', draft.accountId.toString());
      formData.append('to', draft.to.map((r) => r.email).join(', '));
      formData.append('subject', draft.subject);
      formData.append('body', draft.bodyHtml);

      if (draft.cc.length > 0) {
        formData.append('cc', draft.cc.map((r) => r.email).join(', '));
      }
      if (draft.bcc.length > 0) {
        formData.append('bcc', draft.bcc.map((r) => r.email).join(', '));
      }
      if (draft.draftUid) {
        formData.append('draftUid', draft.draftUid.toString());
      }

      draft.attachments.forEach((att) => {
        formData.append('attachments', att.file);
      });

      const res = await fetch('/api/send', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (data.success) {
        showToast('Email sent!', 'success');
        // Clean up local draft cache
        try {
          localStorage.removeItem(`sketchmail_draft_${draft.id}`);
        } catch {
          // ignore
        }
        if (onSessionSent) onSessionSent();
      } else {
        showToast(data.error || 'Failed to send email', 'error');
        // Restore window on error so content is not lost
        onUpdateSession(draft.id, { isMinimized: false });
      }
    } catch {
      showToast('Network error sending email', 'error');
      onUpdateSession(draft.id, { isMinimized: false });
    }
  };

  const handleStartSendWithUndo = async (draft: ComposeWindowState) => {
    // Hide / minimize current window while undo window is active
    onCloseSession(draft.id);
    undoDraftRef.current = draft;

    const CANCELLATION_SECONDS = 5;
    setUndoSend({
      id: draft.id,
      draft,
      secondsLeft: CANCELLATION_SECONDS,
    });

    if (undoTimerRef.current) clearInterval(undoTimerRef.current);

    let remaining = CANCELLATION_SECONDS;
    undoTimerRef.current = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        if (undoTimerRef.current) clearInterval(undoTimerRef.current);
        setUndoSend(null);
        if (undoDraftRef.current) {
          executeSend(undoDraftRef.current);
          undoDraftRef.current = null;
        }
      } else {
        setUndoSend((prev) => (prev ? { ...prev, secondsLeft: remaining } : null));
      }
    }, 1000);
  };

  const handleUndo = () => {
    if (undoTimerRef.current) clearInterval(undoTimerRef.current);
    const draftToRestore = undoDraftRef.current;
    setUndoSend(null);
    undoDraftRef.current = null;

    if (draftToRestore) {
      showToast('Sending undone', 'success');
      // Reopen session
      onUpdateSession(draftToRestore.id, { isMinimized: false });
    }
  };

  const handleDiscard = async (id: string) => {
    const session = sessions.find((s) => s.id === id);
    if (!session) return;

    if (session.subject.trim() || session.bodyHtml.trim() || session.to.length > 0) {
      const confirmDiscard = window.confirm('Discard this draft?');
      if (!confirmDiscard) return;
    }

    // If draft was saved in IMAP, delete it
    if (session.draftUid) {
      try {
        await fetch(`/api/drafts?account=${session.accountId}&uid=${session.draftUid}`, {
          method: 'DELETE',
        });
      } catch (err) {
        console.error('Failed to delete IMAP draft:', err);
      }
    }

    try {
      localStorage.removeItem(`sketchmail_draft_${session.id}`);
    } catch {
      // ignore
    }

    onCloseSession(id);
    showToast('Draft discarded', 'success');
    if (onSessionSent) onSessionSent();
  };

  const handleScheduleSend = (draft: ComposeWindowState, scheduleDate: Date) => {
    onCloseSession(draft.id);
    const formattedDate = scheduleDate.toLocaleString([], {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    showToast(`Email scheduled for ${formattedDate}`, 'success');
  };

  return (
    <>
      {/* Active compose sessions */}
      {sessions.map((session, idx) => (
        <ComposeWindow
          key={session.id}
          state={session}
          onUpdateState={onUpdateSession}
          onClose={onCloseSession}
          onSend={handleStartSendWithUndo}
          onScheduleSend={handleScheduleSend}
          onDiscard={handleDiscard}
          contacts={contacts}
          index={idx}
        />
      ))}

      {/* Undo Send Floating Snackbar */}
      {undoSend && (
        <div className="sketch-box undo-send-snackbar">
          <div className="undo-send-content">
            <span className="undo-icon">✉️</span>
            <span>Sending email in {undoSend.secondsLeft}s...</span>
          </div>
          <button type="button" className="btn-sketch primary undo-action-btn" onClick={handleUndo}>
            Undo
          </button>
        </div>
      )}
    </>
  );
}

