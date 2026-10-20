'use client';

import dynamic from 'next/dynamic';

const MailApp = dynamic(() => import('@/components/MailApp'), {
  ssr: false,
  loading: () => (
    <div
      className="app-container"
      style={{ alignItems: 'center', justifyContent: 'center', height: '100vh', background: 'var(--paper)' }}
      suppressHydrationWarning
    >
      <div
        className="sketch-box"
        style={{ padding: '28px 40px', textAlign: 'center', background: 'var(--paper)' }}
        suppressHydrationWarning
      >
        <div className="loading-spinner" style={{ margin: '0 auto 14px auto' }} />
        <div style={{ fontFamily: 'var(--font-sketch)', fontSize: '26px', fontWeight: 700, color: 'var(--blue-ink)' }}>
          Opening SketchMail...
        </div>
        <div style={{ fontFamily: 'var(--font-hand)', fontSize: '15px', color: 'var(--ink-lighter)', marginTop: '4px' }}>
          Loading your notebook & inbox ✏️
        </div>
      </div>
    </div>
  ),
});

export default function Home() {
  return <MailApp />;
}
