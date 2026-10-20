'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { EmailAccount, EmailMessage } from '@/types/email';
import { ComposeWindowState } from '@/types/compose';
import Sidebar from '@/components/Sidebar';
import EmailList from '@/components/EmailList';
import EmailViewer from '@/components/EmailViewer';
import ResizableDivider from '@/components/ResizableDivider';
import PanelLayoutMenu from '@/components/PanelLayoutMenu';
import ComposeContainer from '@/components/compose/ComposeContainer';
import Toast from '@/components/Toast';

interface FolderCounts {
  [key: string]: { total: number; unseen: number };
}

function isInputElement(el: EventTarget | null): boolean {
  if (!el || !(el instanceof HTMLElement)) return false;
  const tag = el.tagName.toLowerCase();
  return (
    tag === 'input' ||
    tag === 'textarea' ||
    tag === 'select' ||
    el.isContentEditable ||
    Boolean(el.closest('[contenteditable="true"]'))
  );
}

export default function MailApp() {
  const [accounts, setAccounts] = useState<EmailAccount[]>([]);
  const [activeAccount, setActiveAccount] = useState<number>(1);
  const [activeFolder, setActiveFolder] = useState<string>('inbox');
  const [emails, setEmails] = useState<EmailMessage[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEmail, setSelectedEmail] = useState<EmailMessage | null>(null);
  const [folderCounts, setFolderCounts] = useState<FolderCounts>({});
  const [loading, setLoading] = useState(false);
  const [loadingEmail, setLoadingEmail] = useState(false);
  const [markingAllRead, setMarkingAllRead] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [composeSessions, setComposeSessions] = useState<ComposeWindowState[]>([]);

  // Draggable / Resizable panel states (load directly from localStorage on client with no hydration mismatch)
  const [sidebarWidth, setSidebarWidth] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('sketchmail_sidebar_width');
        if (saved) {
          const num = Number(saved);
          if (!isNaN(num) && num >= 180 && num <= 460) return num;
        }
      } catch {}
    }
    return 260;
  });

  const [emailListWidth, setEmailListWidth] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('sketchmail_list_width');
        if (saved) {
          const num = Number(saved);
          if (!isNaN(num) && num >= 260 && num <= 680) return num;
        }
      } catch {}
    }
    return 400;
  });

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      try {
        return localStorage.getItem('sketchmail_sidebar_collapsed') === 'true';
      } catch {}
    }
    return false;
  });

  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Zoom scale state (defaults to 1.08, ~8% comfortable zoom)
  const [zoomLevel, setZoomLevel] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('sketchmail_zoom_level');
        if (saved) {
          const num = Number(saved);
          if (!isNaN(num) && num >= 0.9 && num <= 1.4) return num;
        }
      } catch {}
    }
    return 1.08;
  });

  const handleZoomChange = useCallback((val: number) => {
    const clamped = Math.round(Math.max(0.9, Math.min(1.4, val)) * 100) / 100;
    setZoomLevel(clamped);
    try {
      localStorage.setItem('sketchmail_zoom_level', String(clamped));
      document.documentElement.style.setProperty('--app-zoom', String(clamped));
    } catch {}
  }, []);

  useEffect(() => {
    try {
      document.documentElement.style.setProperty('--app-zoom', String(zoomLevel));
    } catch {}
  }, [zoomLevel]);

  const handleSidebarWidthChange = (val: number) => {
    setSidebarWidth(val);
    try {
      localStorage.setItem('sketchmail_sidebar_width', String(val));
    } catch {}
  };

  const handleEmailListWidthChange = (val: number) => {
    setEmailListWidth(val);
    try {
      localStorage.setItem('sketchmail_list_width', String(val));
    } catch {}
  };

  const handleToggleSidebarCollapse = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('sketchmail_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  const handleResetLayout = useCallback(() => {
    setSidebarWidth(260);
    setEmailListWidth(400);
    setIsSidebarCollapsed(false);
    handleZoomChange(1.08);
    try {
      localStorage.setItem('sketchmail_sidebar_width', '260');
      localStorage.setItem('sketchmail_list_width', '400');
      localStorage.setItem('sketchmail_sidebar_collapsed', 'false');
    } catch {}
    setToast({ message: 'Panel widths & zoom reset to default', type: 'success' });
    setTimeout(() => setToast(null), 3000);
  }, [handleZoomChange]);

  // Fetch accounts on mount
  useEffect(() => {
    fetch('/api/accounts')
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setAccounts(data.data);
      })
      .catch(console.error);
  }, []);

  // Fetch folder counts when account changes
  const fetchFolderCounts = useCallback(async () => {
    try {
      const res = await fetch(`/api/folders?account=${activeAccount}`);
      const data = await res.json();
      if (data.success) setFolderCounts(data.data);
    } catch (err) {
      console.error('Failed to fetch folder counts:', err);
    }
  }, [activeAccount]);

  useEffect(() => {
    fetchFolderCounts();
  }, [fetchFolderCounts]);

  // Fetch emails when account or folder changes
  const fetchEmails = useCallback(async () => {
    setLoading(true);
    setSelectedEmail(null);
    try {
      const res = await fetch(`/api/emails?account=${activeAccount}&folder=${activeFolder}`);
      const data = await res.json();
      if (data.success) {
        setEmails(data.data.messages);
      } else {
        showToast(data.error || 'Failed to load emails', 'error');
        setEmails([]);
      }
    } catch {
      showToast('Network error loading emails', 'error');
      setEmails([]);
    } finally {
      setLoading(false);
    }
  }, [activeAccount, activeFolder]);

  useEffect(() => {
    fetchEmails();
  }, [fetchEmails]);

  // Derived contacts list from recent messages for autocomplete
  const contacts = useMemo(() => {
    const map = new Map<string, string>();
    emails.forEach((e) => {
      e.from?.forEach((f) => {
        if (f.address && !map.has(f.address.toLowerCase())) {
          map.set(f.address.toLowerCase(), f.name || f.address);
        }
      });
      e.to?.forEach((t) => {
        if (t.address && !map.has(t.address.toLowerCase())) {
          map.set(t.address.toLowerCase(), t.name || t.address);
        }
      });
    });
    return Array.from(map.entries()).map(([address, name]) => ({ address, name }));
  }, [emails]);

  // Toggle read/unread status for an email
  const handleToggleRead = useCallback(
    async (uid: number, targetSeen: boolean) => {
      // 1. Optimistic UI update
      setEmails((prev) =>
        prev.map((e) => (e.uid === uid ? { ...e, seen: targetSeen } : e))
      );
      if (selectedEmail && selectedEmail.uid === uid) {
        setSelectedEmail((prev) => (prev ? { ...prev, seen: targetSeen } : null));
      }
      setFolderCounts((prev) => {
        const curr = prev[activeFolder];
        if (!curr) return prev;
        const delta = targetSeen ? -1 : 1;
        return {
          ...prev,
          [activeFolder]: { ...curr, unseen: Math.max(0, curr.unseen + delta) },
        };
      });

      // 2. Persist to IMAP backend
      try {
        const res = await fetch(`/api/emails/${uid}?account=${activeAccount}&folder=${activeFolder}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ seen: targetSeen }),
        });
        const data = await res.json();
        if (!data.success) {
          showToast('Failed to update email status', 'error');
          fetchEmails();
          fetchFolderCounts();
        } else {
          showToast(targetSeen ? 'Marked as read' : 'Marked as unread', 'success');
        }
      } catch {
        showToast('Network error updating status', 'error');
        fetchEmails();
        fetchFolderCounts();
      }
    },
    [activeAccount, activeFolder, fetchEmails, fetchFolderCounts, selectedEmail]
  );

  const filteredEmails = useMemo(() => {
    if (!searchQuery) return emails;
    const lower = searchQuery.toLowerCase();
    return emails.filter((e) => {
      const fromMatches = e.from.some((f) => (f.name || f.address).toLowerCase().includes(lower));
      const toMatches = e.to.some((t) => (t.name || t.address).toLowerCase().includes(lower));
      return (
        e.subject.toLowerCase().includes(lower) ||
        e.snippet.toLowerCase().includes(lower) ||
        fromMatches ||
        toMatches
      );
    });
  }, [emails, searchQuery]);

  // Mark all emails as read in the current view/folder
  const handleMarkAllRead = useCallback(async () => {
    const unreadEmails = filteredEmails.filter((e) => !e.seen);
    if (unreadEmails.length === 0) return;

    setMarkingAllRead(true);
    const unreadUids = unreadEmails.map((e) => e.uid);

    // 1. Optimistic UI update: mark all emails as seen immediately
    setEmails((prev) =>
      prev.map((e) => (unreadUids.includes(e.uid) ? { ...e, seen: true } : e))
    );
    if (selectedEmail && unreadUids.includes(selectedEmail.uid)) {
      setSelectedEmail((prev) => (prev ? { ...prev, seen: true } : null));
    }
    setFolderCounts((prev) => {
      const curr = prev[activeFolder];
      if (!curr) return prev;
      return {
        ...prev,
        [activeFolder]: { ...curr, unseen: 0 },
      };
    });

    // 2. Call backend IMAP API
    try {
      const res = await fetch(`/api/emails?account=${activeAccount}&folder=${activeFolder}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uids: unreadUids }),
      });
      const data = await res.json();
      if (!data.success) {
        showToast(data.error || 'Failed to mark all as read', 'error');
        fetchEmails();
        fetchFolderCounts();
      } else {
        showToast(`Marked ${unreadUids.length} email${unreadUids.length > 1 ? 's' : ''} as read`, 'success');
      }
    } catch {
      showToast('Network error marking all as read', 'error');
      fetchEmails();
      fetchFolderCounts();
    } finally {
      setMarkingAllRead(false);
    }
  }, [activeAccount, activeFolder, fetchEmails, fetchFolderCounts, filteredEmails, selectedEmail]);

  // Global Keyboard shortcuts for resizing & email navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore when focused inside text inputs, textareas, or TipTap editor
      if (isInputElement(e.target)) return;

      // Mark all read in current view: Shift+A
      if ((e.key === 'a' || e.key === 'A') && e.shiftKey) {
        e.preventDefault();
        handleMarkAllRead();
        return;
      }

      // Toggle read / unread on currently selected email: U
      if ((e.key === 'u' || e.key === 'U') && selectedEmail) {
        e.preventDefault();
        handleToggleRead(selectedEmail.uid, !selectedEmail.seen);
        return;
      }

      // Toggle sidebar: Ctrl+B or Cmd+B
      if ((e.ctrlKey || e.metaKey) && (e.key === 'b' || e.key === 'B')) {
        e.preventDefault();
        handleToggleSidebarCollapse();
        return;
      }

      // Shrink sidebar: [
      if (e.key === '[') {
        e.preventDefault();
        setSidebarWidth((prev) => {
          const next = Math.max(180, prev - 15);
          localStorage.setItem('sketchmail_sidebar_width', String(next));
          return next;
        });
        return;
      }

      // Grow sidebar: ]
      if (e.key === ']') {
        e.preventDefault();
        setIsSidebarCollapsed(false);
        setSidebarWidth((prev) => {
          const next = Math.min(460, prev + 15);
          localStorage.setItem('sketchmail_sidebar_width', String(next));
          return next;
        });
        return;
      }

      // Shrink email list: {
      if (e.key === '{') {
        e.preventDefault();
        setEmailListWidth((prev) => {
          const next = Math.max(260, prev - 20);
          localStorage.setItem('sketchmail_list_width', String(next));
          return next;
        });
        return;
      }

      // Grow email list: }
      if (e.key === '}') {
        e.preventDefault();
        setEmailListWidth((prev) => {
          const next = Math.min(680, prev + 20);
          localStorage.setItem('sketchmail_list_width', String(next));
          return next;
        });
        return;
      }

      // Reset panels: \
      if (e.key === '\\') {
        e.preventDefault();
        handleResetLayout();
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleMarkAllRead, handleResetLayout, handleToggleRead, selectedEmail]);

  // Fetch single email or open draft directly if in drafts folder
  const handleSelectEmail = async (email: EmailMessage) => {
    if (activeFolder === 'drafts') {
      try {
        const res = await fetch(`/api/emails/${email.uid}?account=${activeAccount}&folder=drafts`);
        const data = await res.json();
        if (data.success) {
          const full = data.data;
          // Check if session already open
          const existing = composeSessions.find((s) => s.draftUid === email.uid);
          if (existing) {
            handleUpdateSession(existing.id, { isMinimized: false });
            return;
          }

          const draftSession: ComposeWindowState = {
            id: 'draft-' + email.uid,
            accountId: activeAccount,
            to: (full.to || []).map((t: { address: string; name?: string }) => ({
              email: t.address,
              name: t.name,
              isValid: true,
            })),
            cc: (full.cc || []).map((c: { address: string; name?: string }) => ({
              email: c.address,
              name: c.name,
              isValid: true,
            })),
            bcc: [],
            subject: full.subject === '(No Subject)' ? '' : full.subject,
            bodyHtml: full.bodyHtml || (full.body ? `<p>${full.body.replace(/\n/g, '<br>')}</p>` : ''),
            attachments: [],
            isMinimized: false,
            isMaximized: false,
            draftUid: email.uid,
            saveStatus: 'saved',
            showCc: (full.cc || []).length > 0,
            showBcc: false,
            showFormatting: true,
          };

          setComposeSessions((prev) => [...prev, draftSession]);
          return;
        }
      } catch (err) {
        console.error('Failed to open draft:', err);
      }
    }

    // 1. Immediately mark as seen in the local email list state (Optimistic UI)
    if (!email.seen) {
      setEmails((prev) =>
        prev.map((e) => (e.uid === email.uid ? { ...e, seen: true } : e))
      );
      setFolderCounts((prev) => {
        const curr = prev[activeFolder];
        if (!curr || curr.unseen <= 0) return prev;
        return {
          ...prev,
          [activeFolder]: { ...curr, unseen: curr.unseen - 1 },
        };
      });
    }

    setLoadingEmail(true);
    try {
      // 2. Fetch full email from IMAP (which automatically adds the \Seen flag on backend)
      const res = await fetch(`/api/emails/${email.uid}?account=${activeAccount}&folder=${activeFolder}`);
      const data = await res.json();
      if (data.success) {
        const fullEmail = { ...data.data, seen: true };
        setSelectedEmail(fullEmail);
        // Ensure email list item is marked as seen: true
        setEmails((prev) =>
          prev.map((e) => (e.uid === email.uid ? { ...e, seen: true } : e))
        );
      } else {
        showToast('Failed to load email', 'error');
      }
    } catch {
      showToast('Network error loading email', 'error');
    } finally {
      setLoadingEmail(false);
    }
  };

  const handleDeleteEmail = async (uid: number) => {
    try {
      const res = await fetch(`/api/emails/${uid}?account=${activeAccount}&folder=${activeFolder}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        showToast(activeFolder === 'trash' ? 'Email deleted permanently' : 'Moved to Trash', 'success');
        setSelectedEmail(null);
        fetchEmails();
        fetchFolderCounts();
      } else {
        showToast(data.error || 'Failed to delete', 'error');
      }
    } catch {
      showToast('Network error', 'error');
    }
  };

  // Open a new compose window
  const handleOpenCompose = () => {
    const newSession: ComposeWindowState = {
      id: 'compose-' + Date.now(),
      accountId: activeAccount,
      to: [],
      cc: [],
      bcc: [],
      subject: '',
      bodyHtml: '',
      attachments: [],
      isMinimized: false,
      isMaximized: false,
      saveStatus: 'idle',
      showCc: false,
      showBcc: false,
      showFormatting: true,
    };
    setComposeSessions((prev) => [...prev, newSession]);
  };

  // Handle Reply with thread quote
  const handleReply = (email: EmailMessage) => {
    const fromAddr = email.from[0]?.address || '';
    const fromName = email.from[0]?.name || '';
    const subject = email.subject.startsWith('Re:') ? email.subject : `Re: ${email.subject}`;
    const originalBody = email.bodyHtml || (email.body ? `<p>${email.body.replace(/\n/g, '<br>')}</p>` : '');
    const quoteHeader = `<br><br><div class="email-quote-block"><blockquote><p>On ${new Date(email.date).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}, ${fromName || fromAddr} wrote:</p>${originalBody}</blockquote></div>`;

    const newSession: ComposeWindowState = {
      id: 'reply-' + Date.now(),
      accountId: activeAccount,
      to: [{ email: fromAddr, name: fromName, isValid: true }],
      cc: [],
      bcc: [],
      subject,
      bodyHtml: `<p></p>${quoteHeader}`,
      attachments: [],
      isMinimized: false,
      isMaximized: false,
      saveStatus: 'idle',
      showCc: false,
      showBcc: false,
      showFormatting: true,
    };
    setComposeSessions((prev) => [...prev, newSession]);
  };

  // Handle Forward with header block
  const handleForward = (email: EmailMessage) => {
    const subject = email.subject.startsWith('Fwd:') ? email.subject : `Fwd: ${email.subject}`;
    const fromText = email.from.map((f) => `${f.name} &lt;${f.address}&gt;`).join(', ');
    const toText = email.to.map((t) => `${t.name} &lt;${t.address}&gt;`).join(', ');
    const originalBody = email.bodyHtml || (email.body ? `<p>${email.body.replace(/\n/g, '<br>')}</p>` : '');
    const forwardBlock = `<br><br><div class="email-forward-block"><hr style="border:none;border-top:1px dashed var(--pencil);"><p><strong>---------- Forwarded message ---------</strong><br>From: ${fromText}<br>Date: ${new Date(email.date).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}<br>Subject: ${email.subject}<br>To: ${toText}</p>${originalBody}</div>`;

    const newSession: ComposeWindowState = {
      id: 'fwd-' + Date.now(),
      accountId: activeAccount,
      to: [],
      cc: [],
      bcc: [],
      subject,
      bodyHtml: `<p></p>${forwardBlock}`,
      attachments: [],
      isMinimized: false,
      isMaximized: false,
      saveStatus: 'idle',
      showCc: false,
      showBcc: false,
      showFormatting: true,
    };
    setComposeSessions((prev) => [...prev, newSession]);
  };

  const handleUpdateSession = (id: string, updates: Partial<ComposeWindowState>) => {
    setComposeSessions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...updates } : s))
    );
  };

  const handleCloseSession = (id: string) => {
    setComposeSessions((prev) => prev.filter((s) => s.id !== id));
  };

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleRefresh = () => {
    fetchEmails();
    fetchFolderCounts();
  };

  return (
    <div className={`app-container ${isDragging ? 'is-resizing' : ''}`}>
      {/* 1. Left Section: Sidebar */}
      <Sidebar
        accounts={accounts}
        activeAccount={activeAccount}
        activeFolder={activeFolder}
        folderCounts={folderCounts}
        onAccountChange={(id) => setActiveAccount(id)}
        onFolderChange={(folder) => setActiveFolder(folder)}
        onCompose={handleOpenCompose}
        width={sidebarWidth}
        isCollapsed={isSidebarCollapsed}
      />

      {/* Divider 1: Sidebar Drag Divider */}
      <ResizableDivider
        id="sidebar-divider"
        label="Sidebar"
        value={sidebarWidth}
        min={180}
        max={460}
        defaultValue={260}
        step={10}
        onChange={handleSidebarWidthChange}
        onReset={() => handleSidebarWidthChange(260)}
        canCollapse={true}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={handleToggleSidebarCollapse}
        onDragStateChange={setIsDragging}
      />

      {/* 2. Main Content (Header + Email List + Email Viewer) */}
      <div className="main-content">
        <header className="header">
          {/* Quick toggle if sidebar is collapsed */}
          {isSidebarCollapsed && (
            <button
              className="btn-sketch sidebar-expand-quick-btn"
              onClick={handleToggleSidebarCollapse}
              title="Expand Sidebar (Ctrl+B or ] )"
              aria-label="Expand Sidebar"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" width="18" height="18">
                <polyline points="9 18 15 12 9 6" />
              </svg>
              <span>Folders</span>
            </button>
          )}

          <div className="header-logo">
            <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="2" y="6" width="32" height="24" rx="3" stroke="currentColor" strokeWidth="2.5" fill="none" />
              <path d="M2 9L18 20L34 9" stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <line x1="2" y1="28" x2="12" y2="19" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.4" />
              <line x1="34" y1="28" x2="24" y2="19" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.4" />
            </svg>
            <span className="doodle-underline">SketchMail</span>
          </div>

          <div className="header-search">
            <svg className="header-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              placeholder="Search emails..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="header-actions">
            {/* Panel Layout & Keyboard Drag Menu */}
            <PanelLayoutMenu
              sidebarWidth={sidebarWidth}
              emailListWidth={emailListWidth}
              isSidebarCollapsed={isSidebarCollapsed}
              onSidebarWidthChange={handleSidebarWidthChange}
              onEmailListWidthChange={handleEmailListWidthChange}
              onToggleSidebarCollapse={handleToggleSidebarCollapse}
              onResetLayout={handleResetLayout}
              zoomLevel={zoomLevel}
              onZoomChange={handleZoomChange}
            />

            <button className="btn-sketch" onClick={handleRefresh} title="Refresh emails">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M21 2v6h-6" />
                <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
                <path d="M3 22v-6h6" />
                <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
              </svg>
            </button>
          </div>
        </header>

        <div className="email-list-container">
          {/* Middle Section: Email List */}
          <EmailList
            emails={filteredEmails}
            loading={loading}
            activeFolder={activeFolder}
            selectedUid={selectedEmail?.uid}
            onSelect={handleSelectEmail}
            width={emailListWidth}
            onToggleRead={handleToggleRead}
            onMarkAllRead={handleMarkAllRead}
            markingAllRead={markingAllRead}
          />

          {/* Divider 2: Email List & Viewer Drag Divider */}
          <ResizableDivider
            id="list-divider"
            label="Email List"
            value={emailListWidth}
            min={260}
            max={680}
            defaultValue={400}
            step={10}
            onChange={handleEmailListWidthChange}
            onReset={() => handleEmailListWidthChange(400)}
            canCollapse={false}
            onDragStateChange={setIsDragging}
          />

          {/* Right Section: Email Viewer */}
          <EmailViewer
            email={selectedEmail}
            loading={loadingEmail}
            onDelete={handleDeleteEmail}
            onReply={handleReply}
            onForward={handleForward}
            onToggleRead={handleToggleRead}
          />
        </div>
      </div>

      {/* Gmail-Style Multi-Window Compose Manager & Undo Send */}
      <ComposeContainer
        sessions={composeSessions}
        onUpdateSession={handleUpdateSession}
        onCloseSession={handleCloseSession}
        onSessionSent={() => {
          fetchFolderCounts();
          if (activeFolder === 'sent' || activeFolder === 'drafts') fetchEmails();
        }}
        showToast={showToast}
        contacts={contacts}
      />

      {toast && <Toast message={toast.message} type={toast.type} />}
    </div>
  );
}

