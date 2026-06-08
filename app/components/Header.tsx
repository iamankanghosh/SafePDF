'use client';

import React from 'react';

export default function Header() {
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

          {/* Privacy badge */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            background: 'rgba(67,233,123,0.08)',
            border: '1px solid rgba(67,233,123,0.2)',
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
