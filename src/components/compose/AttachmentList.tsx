'use client';

import React from 'react';
import { AttachmentItem } from '@/types/compose';
import { formatFileSize } from '@/lib/format';

export { formatFileSize };

interface AttachmentListProps {
  attachments: AttachmentItem[];
  onRemove: (id: string) => void;
}

function getFileIcon(type: string, name: string) {
  const ext = name.split('.').pop()?.toLowerCase();
  if (type.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp'].includes(ext || '')) {
    return '🖼️';
  }
  if (type.includes('pdf') || ext === 'pdf') {
    return '📕';
  }
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext || '')) {
    return '📦';
  }
  if (['doc', 'docx', 'txt', 'rtf', 'md'].includes(ext || '')) {
    return '📄';
  }
  if (['xls', 'xlsx', 'csv'].includes(ext || '')) {
    return '📊';
  }
  return '📎';
}

export default function AttachmentList({ attachments, onRemove }: AttachmentListProps) {
  if (attachments.length === 0) return null;

  const totalBytes = attachments.reduce((acc, curr) => acc + curr.size, 0);
  const isOverLimit = totalBytes > 25 * 1024 * 1024; // 25MB email limit

  return (
    <div className="compose-attachments-bar">
      <div className="attachments-header">
        <span className="attachments-count">
          📎 Attachments ({attachments.length}) — {formatFileSize(totalBytes)}
        </span>
        {isOverLimit && (
          <span className="attachments-warning">
            ⚠️ Total size exceeds standard 25MB email limit!
          </span>
        )}
      </div>

      <div className="attachments-chips-grid">
        {attachments.map((att) => (
          <div key={att.id} className="attachment-chip">
            <span className="attachment-icon">{getFileIcon(att.type, att.name)}</span>
            <div className="attachment-info">
              <span className="attachment-name" title={att.name}>{att.name}</span>
              <span className="attachment-size">{formatFileSize(att.size)}</span>
            </div>
            <button
              type="button"
              className="attachment-remove-btn"
              title="Remove attachment"
              onClick={() => onRemove(att.id)}
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
