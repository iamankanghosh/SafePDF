'use client';

import React, { useEffect, useState } from 'react';

export default function Header() {
  const [dark, setDark] = useState(false);

  // Sync with saved preference on mount
  useEffect(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark') {
      setDark(true);
      document.documentElement.setAttribute('data-theme', 'dark');
    }
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    if (next) {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('theme', 'light');
    }
  };

  return (
    <header style={{ position: 'relative', zIndex: 10, padding: '24px 0 0' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 38, height: 38,
              background: 'linear-gradient(135deg, var(--accent), #8b5cf6)',
              borderRadius: 10,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 4px 16px rgba(108,99,255,0.4)',
            }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <polyline points="7 10 12 15 17 10" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <line x1="12" y1="15" x2="12" y2="3" stroke="white" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            </div>
            <div>
              <div style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 18, color: 'var(--text)', lineHeight: 1.1 }}>
                SafePDF 
              </div>
              <div style={{ fontSize: 11, color: 'var(--text3)', letterSpacing: '0.5px' }}>
                LOCAL PROCESSING
              </div>
            </div>
          </div>

          {/* Right side: privacy badge + theme toggle */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {/* Privacy badge */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: dark ? 'rgba(67,233,123,0.08)' : 'rgba(22,163,74,0.08)',
              border: dark ? '1px solid rgba(67,233,123,0.2)' : '1px solid rgba(22,163,74,0.2)',
              borderRadius: 24, padding: '8px 16px',
            }}>
              <div style={{
                width: 8, height: 8, borderRadius: '50%',
                background: 'var(--accent3)',
                boxShadow: '0 0 8px var(--accent3)',
                animation: 'pulse 2s ease-in-out infinite',
              }} />
              <span style={{ fontSize: 12, color: 'var(--accent3)', fontFamily: 'Syne, sans-serif', fontWeight: 600 }}>
                100% Private — No Uploads
              </span>
            </div>

            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
              style={{
                width: 40, height: 40,
                borderRadius: 10,
                border: '1px solid var(--border2)',
                background: 'var(--surface2)',
                color: 'var(--text2)',
                cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'all 0.2s ease',
                flexShrink: 0,
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLButtonElement).style.background = 'var(--surface3)';
                (e.currentTarget as HTMLButtonElement).style.color = 'var(--text)';
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLButtonElement).style.background = 'var(--surface2)';
                (e.currentTarget as HTMLButtonElement).style.color = 'var(--text2)';
              }}
            >
              {dark ? (
                /* Sun icon */
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="5"/>
                  <line x1="12" y1="1" x2="12" y2="3"/>
                  <line x1="12" y1="21" x2="12" y2="23"/>
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                  <line x1="1" y1="12" x2="3" y2="12"/>
                  <line x1="21" y1="12" x2="23" y2="12"/>
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
                  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
                </svg>
              ) : (
                /* Moon icon */
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Hero */}
        <div style={{ marginTop: 48, marginBottom: 40, textAlign: 'center' }}>
          <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className="badge badge-accent">✦ Browser-Only Processing</span>
            <span className="badge badge-green">✓ Aadhaar &amp; Passport Safe</span>
            <span className="badge badge-gray">⚡ No Size Limits</span>
          </div>
          <h1 style={{
            fontFamily: 'Syne, sans-serif',
            fontSize: 'clamp(32px, 5vw, 56px)',
            fontWeight: 800,
            lineHeight: 1.1,
            color: 'var(--text)',
            marginBottom: 16,
          }}>
            Compress Files{' '}
            <span style={{
              background: 'linear-gradient(135deg, var(--accent), #ec4899)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}>
              Without
            </span>
            {' '}Leaving Your Device
          </h1>
          <p style={{ fontSize: 17, color: 'var(--text2)', maxWidth: 520, margin: '0 auto', lineHeight: 1.6 }}>
            All compression happens locally in your browser. Your sensitive documents — Aadhaar, PAN, Passport — never touch any server.
          </p>
        </div>
      </div>
    </header>
  );
}
