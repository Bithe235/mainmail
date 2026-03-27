'use client';

import { useState, useEffect, useCallback } from 'react';
import { EmailAccount, EmailMessage } from '@/types/email';
import Sidebar from '@/components/Sidebar';
import EmailList from '@/components/EmailList';
import EmailViewer from '@/components/EmailViewer';
import ComposeModal from '@/components/ComposeModal';
import Toast from '@/components/Toast';

interface FolderCounts {
  [key: string]: { total: number; unseen: number };
}

export default function Home() {
  const [accounts, setAccounts] = useState<EmailAccount[]>([]);
  const [activeAccount, setActiveAccount] = useState<number>(1);
  const [activeFolder, setActiveFolder] = useState<string>('inbox');
  const [emails, setEmails] = useState<EmailMessage[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEmail, setSelectedEmail] = useState<EmailMessage | null>(null);
  const [folderCounts, setFolderCounts] = useState<FolderCounts>({});
  const [loading, setLoading] = useState(false);
  const [loadingEmail, setLoadingEmail] = useState(false);
  const [showCompose, setShowCompose] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [replyData, setReplyData] = useState<{ to: string; subject: string } | null>(null);

  // Fetch accounts on mount
  useEffect(() => {
    fetch('/api/accounts')
      .then(res => res.json())
      .then(data => {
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
    } catch (err) {
      showToast('Network error loading emails', 'error');
      setEmails([]);
    } finally {
      setLoading(false);
    }
  }, [activeAccount, activeFolder]);

  useEffect(() => {
    fetchEmails();
  }, [fetchEmails]);

  // Fetch single email
  const handleSelectEmail = async (email: EmailMessage) => {
    setLoadingEmail(true);
    try {
      const res = await fetch(`/api/emails/${email.uid}?account=${activeAccount}&folder=${activeFolder}`);
      const data = await res.json();
      if (data.success) {
        setSelectedEmail(data.data);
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

  const handleSendEmail = async (to: string, subject: string, body: string, cc?: string, attachments?: File[]) => {
    try {
      const formData = new FormData();
      formData.append('account', activeAccount.toString());
      formData.append('to', to);
      formData.append('subject', subject);
      if (body) formData.append('body', body);
      if (cc) formData.append('cc', cc);
      
      if (attachments) {
        attachments.forEach(file => {
          formData.append('attachments', file);
        });
      }

      const res = await fetch('/api/send', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (data.success) {
        showToast('Email sent!', 'success');
        setShowCompose(false);
        setReplyData(null);
        if (activeFolder === 'sent') fetchEmails();
      } else {
        showToast(data.error || 'Failed to send', 'error');
      }
    } catch {
      showToast('Network error sending email', 'error');
    }
  };

  const handleReply = (email: EmailMessage) => {
    const fromAddr = email.from[0]?.address || '';
    setReplyData({
      to: fromAddr,
      subject: email.subject.startsWith('Re:') ? email.subject : `Re: ${email.subject}`,
    });
    setShowCompose(true);
  };

  const handleForward = (email: EmailMessage) => {
    setReplyData({
      to: '',
      subject: email.subject.startsWith('Fwd:') ? email.subject : `Fwd: ${email.subject}`,
    });
    setShowCompose(true);
  };

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleRefresh = () => {
    fetchEmails();
    fetchFolderCounts();
  };

  const filteredEmails = emails.filter((e) => {
    if (!searchQuery) return true;
    const lower = searchQuery.toLowerCase();
    const fromMatches = e.from.some(f => (f.name || f.address).toLowerCase().includes(lower));
    const toMatches = e.to.some(t => (t.name || t.address).toLowerCase().includes(lower));
    return (
      e.subject.toLowerCase().includes(lower) ||
      e.snippet.toLowerCase().includes(lower) ||
      fromMatches ||
      toMatches
    );
  });

  return (
    <div className="app-container">
      <Sidebar
        accounts={accounts}
        activeAccount={activeAccount}
        activeFolder={activeFolder}
        folderCounts={folderCounts}
        onAccountChange={(id) => setActiveAccount(id)}
        onFolderChange={(folder) => setActiveFolder(folder)}
        onCompose={() => { setReplyData(null); setShowCompose(true); }}
      />
      <div className="main-content">
        <header className="header">
          <div className="header-logo">
            <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="2" y="6" width="32" height="24" rx="3" stroke="currentColor" strokeWidth="2.5" fill="none" />
              <path d="M2 9L18 20L34 9" stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <line x1="2" y1="28" x2="12" y2="19" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.4"/>
              <line x1="34" y1="28" x2="24" y2="19" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.4"/>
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
            <button className="btn-sketch" onClick={handleRefresh} title="Refresh">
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
          <EmailList
            emails={filteredEmails}
            loading={loading}
            activeFolder={activeFolder}
            selectedUid={selectedEmail?.uid}
            onSelect={handleSelectEmail}
          />
          <EmailViewer
            email={selectedEmail}
            loading={loadingEmail}
            onDelete={handleDeleteEmail}
            onReply={handleReply}
            onForward={handleForward}
          />
        </div>
      </div>

      {showCompose && (
        <ComposeModal
          onClose={() => { setShowCompose(false); setReplyData(null); }}
          onSend={handleSendEmail}
          replyTo={replyData?.to}
          replySubject={replyData?.subject}
        />
      )}

      {toast && <Toast message={toast.message} type={toast.type} />}
    </div>
  );
}
