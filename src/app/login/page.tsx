'use client';

import React, { useState } from 'react';
import Toast from '@/components/Toast';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      showToast('Please enter both username and password', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = await res.json();
      if (data.success) {
        showToast('Login successful! Unlocking notebook...', 'success');
        // Force full document navigation so new cookie is sent cleanly to server & proxy
        setTimeout(() => {
          window.location.href = '/';
        }, 300);
      } else {
        showToast(data.error || 'Invalid credentials', 'error');
      }
    } catch {
      showToast('Login network request failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container" style={{ alignItems: 'center', justifyContent: 'center' }}>
      <div className="sketch-box" style={{ padding: '40px', width: '100%', maxWidth: '420px', background: 'var(--paper)' }}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div className="header-logo" style={{ justifyContent: 'center', marginBottom: '16px' }}>
            <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="2" y="6" width="32" height="24" rx="3" stroke="currentColor" strokeWidth="2.5" fill="none" />
              <path d="M2 9L18 20L34 9" stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="doodle-underline">SketchMail</span>
          </div>
          <p style={{ color: 'var(--ink-lighter)', fontSize: '18px', fontFamily: 'var(--font-sketch)' }}>
            Admin Access Required
          </p>
        </div>

        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="compose-field" style={{ borderBottom: '2px solid var(--ink)', padding: '8px 0' }}>
            <label style={{ minWidth: '80px', color: 'var(--ink)' }}>Username</label>
            <input
              type="text"
              name="username"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Username"
              style={{ fontWeight: 600 }}
              autoFocus
            />
          </div>
          
          <div className="compose-field" style={{ borderBottom: '2px solid var(--ink)', padding: '8px 0' }}>
            <label style={{ minWidth: '80px', color: 'var(--ink)' }}>Password</label>
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              style={{ fontWeight: 600 }}
            />
          </div>

          <button 
            type="submit" 
            className="btn-sketch primary" 
            style={{ marginTop: '24px', justifyContent: 'center', fontSize: '18px', padding: '12px' }}
            disabled={loading}
          >
            {loading ? (
              <>
                <div className="loading-spinner" style={{ width: 18, height: 18, borderWidth: 2 }} />
                <span>Authenticating...</span>
              </>
            ) : (
              'Unlock Secure Email'
            )}
          </button>
        </form>
      </div>

      {toast && <Toast message={toast.message} type={toast.type} />}
    </div>
  );
}
