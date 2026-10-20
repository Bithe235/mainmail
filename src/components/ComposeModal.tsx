'use client';

import React, { useState } from 'react';
import { ComposeWindowState } from '@/types/compose';
import ComposeWindow from './compose/ComposeWindow';

interface ComposeModalProps {
  onClose: () => void;
  onSend: (to: string, subject: string, body: string, cc?: string, attachments?: File[]) => Promise<void>;
  replyTo?: string;
  replySubject?: string;
  initialBody?: string;
  accountId?: number;
}

export default function ComposeModal({
  onClose,
  onSend,
  replyTo,
  replySubject,
  initialBody,
  accountId = 1,
}: ComposeModalProps) {
  const [session, setSession] = useState<ComposeWindowState>({
    id: 'legacy-compose-modal',
    accountId,
    to: replyTo ? [{ email: replyTo, isValid: true }] : [],
    cc: [],
    bcc: [],
    subject: replySubject || '',
    bodyHtml: initialBody || '<p></p>',
    attachments: [],
    isMinimized: false,
    isMaximized: false,
    saveStatus: 'idle',
    showCc: false,
    showBcc: false,
    showFormatting: true,
  });

  const handleUpdate = (_: string, updates: Partial<ComposeWindowState>) => {
    setSession((prev) => ({ ...prev, ...updates }));
  };

  const handleSend = async (draft: ComposeWindowState) => {
    const toStr = draft.to.map((r) => r.email).join(', ');
    const ccStr = draft.cc.length > 0 ? draft.cc.map((r) => r.email).join(', ') : undefined;
    const files = draft.attachments.map((a) => a.file);
    await onSend(toStr, draft.subject, draft.bodyHtml, ccStr, files);
    onClose();
  };

  return (
    <div className="compose-legacy-wrapper">
      <ComposeWindow
        state={session}
        onUpdateState={handleUpdate}
        onClose={onClose}
        onSend={handleSend}
        onDiscard={onClose}
        index={0}
      />
    </div>
  );
}
