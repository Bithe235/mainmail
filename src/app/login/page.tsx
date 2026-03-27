'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Toast from '@/components/Toast';

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      showToast('Please enter both username and password', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (data.success) {
        showToast('Login successful!', 'success');
        router.push('/');
        router.refresh();
      } else {
        showToast(data.error || 'Invalid credentials', 'error');
      }
    } catch {
      showToast('Login failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container" style={{ alignItems: 'center', justifyContent: 'center' }}>
      <div className="sketch-box" style={{ padding: '40px', width: '100%', maxWidth: '400px', background: 'var(--paper)' }}>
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
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
              style={{ fontWeight: 600 }}
              autoFocus
            />
          </div>
          
          <div className="compose-field" style={{ borderBottom: '2px solid var(--ink)', padding: '8px 0' }}>
            <label style={{ minWidth: '80px', color: 'var(--ink)' }}>Password</label>
            <input
              type="password"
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
            {loading ? 'Authenticating...' : 'Unlock Secure Email'}
          </button>
        </form>
      </div>

      {toast && <Toast message={toast.message} type={toast.type} />}
    </div>
  );
}
