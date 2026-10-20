'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { EmailAccount } from '@/types/email';

interface SidebarProps {
  accounts: EmailAccount[];
  activeAccount: number;
  activeFolder: string;
  folderCounts: Record<string, { total: number; unseen: number }>;
  onAccountChange: (id: number) => void;
  onFolderChange: (folder: string) => void;
  onCompose: () => void;
  width?: number;
  isCollapsed?: boolean;
}

const folders = [
  { name: 'Inbox', key: 'inbox', icon: 'inbox' },
  { name: 'Sent', key: 'sent', icon: 'sent' },
  { name: 'Drafts', key: 'drafts', icon: 'drafts' },
  { name: 'Trash', key: 'trash', icon: 'trash' },
  { name: 'Spam', key: 'spam', icon: 'spam' },
];

const FolderIcon = ({ type }: { type: string }) => {
  switch (type) {
    case 'inbox':
      return (
        <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <polyline points="22,12 16,12 14,15 10,15 8,12 2,12" />
          <path d="M5.45,5.11 L2,12 L2,18 C2,19.1 2.9,20 4,20 L20,20 C21.1,20 22,19.1 22,18 L22,12 L18.55,5.11 C18.21,4.43 17.52,4 16.76,4 L7.24,4 C6.48,4 5.79,4.43 5.45,5.11 Z" />
        </svg>
      );
    case 'sent':
      return (
        <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <line x1="22" y1="2" x2="11" y2="13" />
          <polygon points="22,2 15,22 11,13 2,9" />
        </svg>
      );
    case 'drafts':
      return (
        <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M14,2 L6,2 C4.9,2 4,2.9 4,4 L4,20 C4,21.1 4.9,22 6,22 L18,22 C19.1,22 20,21.1 20,20 L20,8 Z" />
          <polyline points="14,2 14,8 20,8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
        </svg>
      );
    case 'trash':
      return (
        <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <polyline points="3,6 5,6 21,6" />
          <path d="M19,6 L19,20 C19,21.1 18.1,22 17,22 L7,22 C5.9,22 5,21.1 5,20 L5,6 M8,6 L8,4 C8,2.9 8.9,2 10,2 L14,2 C15.1,2 16,2.9 16,4 L16,6" />
        </svg>
      );
    case 'spam':
      return (
        <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
      );
    default:
      return null;
  }
};

export default function Sidebar({
  accounts,
  activeAccount,
  activeFolder,
  folderCounts,
  onAccountChange,
  onFolderChange,
  onCompose,
  width,
  isCollapsed = false,
}: SidebarProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const router = useRouter();

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  const currentAccount = accounts.find((a) => a.id === activeAccount);

  const getInitial = (label: string) => label.charAt(0).toUpperCase();

  const avatarColors = ['#2b5ea7', '#c23b22', '#3a7d44'];

  return (
    <aside
      className={`sidebar ${isCollapsed ? 'is-collapsed' : ''}`}
      style={
        isCollapsed
          ? { width: 0, minWidth: 0, maxWidth: 0, padding: 0, borderRight: 'none', overflow: 'hidden', opacity: 0 }
          : (width !== undefined ? { width, minWidth: width, maxWidth: width } : undefined)
      }
      aria-hidden={isCollapsed}
    >
      {/* Account Switcher */}
      <div
        className={`account-switcher ${dropdownOpen ? 'open' : ''}`}
        onClick={() => setDropdownOpen(!dropdownOpen)}
      >
        <div className="account-current">
          <div
            className="account-avatar"
            style={{ background: avatarColors[(activeAccount - 1) % 3] }}
          >
            {currentAccount ? getInitial(currentAccount.label) : '?'}
          </div>
          <div className="account-info">
            <div className="account-label">{currentAccount?.label || 'Select Account'}</div>
            <div className="account-email">{currentAccount?.user || ''}</div>
          </div>
          <svg className="account-dropdown-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <polyline points="6,9 12,15 18,9" />
          </svg>
        </div>

        {dropdownOpen && (
          <div className="account-dropdown">
            {accounts.map((acc, idx) => (
              <div
                key={acc.id}
                className={`account-option ${acc.id === activeAccount ? 'active' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onAccountChange(acc.id);
                  setDropdownOpen(false);
                }}
              >
                <div
                  className="account-avatar"
                  style={{ background: avatarColors[idx % 3], width: 30, height: 30, fontSize: 14 }}
                >
                  {getInitial(acc.label)}
                </div>
                <div className="account-info">
                  <div className="account-label" style={{ fontSize: 16 }}>{acc.label}</div>
                  <div className="account-email">{acc.user}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Compose Button */}
      <button className="compose-btn" onClick={onCompose}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
        Compose
      </button>

      {/* Folder List */}
      <ul className="folder-list">
        {folders.map((folder) => {
          const count = folderCounts[folder.key];
          const displayCount = folder.key === 'inbox' ? count?.unseen : count?.total;

          return (
            <li
              key={folder.key}
              className={`folder-item ${activeFolder === folder.key ? 'active' : ''}`}
              onClick={() => onFolderChange(folder.key)}
            >
              <FolderIcon type={folder.icon} />
              <span>{folder.name}</span>
              {displayCount !== undefined && displayCount > 0 && (
                <span className="count">{displayCount}</span>
              )}
            </li>
          );
        })}
      </ul>

      <div style={{ marginTop: 'auto', padding: '16px' }}>
        <button 
          className="btn-sketch danger" 
          onClick={handleLogout}
          style={{ width: '100%', justifyContent: 'center' }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
          Lock Inbox
        </button>
      </div>
    </aside>
  );
}
