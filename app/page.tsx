'use client';

import React, { useState } from 'react';
import Header from './components/Header';
import ImageCompressor from './components/ImageCompressor';
import PDFCompressor from './components/PDFCompressor';
import PDFMerger from './components/PDFMerger';

type Tab = 'images' | 'pdf' | 'merge';

const TABS: { id: Tab; label: string; icon: string; desc: string }[] = [
  { id: 'images', label: 'Image Compressor', icon: '🖼️', desc: 'JPEG, PNG, WebP, GIF' },
  { id: 'pdf',    label: 'PDF Compressor',   icon: '📄', desc: 'Reduce PDF size' },
  { id: 'merge',  label: 'Merge PDFs',        icon: '🔗', desc: 'Combine multiple PDFs' },
];

export default function Home() {
  const [tab, setTab] = useState<Tab>('images');

  return (
    <div style={{ minHeight: '100vh', position: 'relative' }}>
      {/* Ambient orbs */}
      <div className="orb" style={{ width: 500, height: 500, top: -200, left: -100, background: 'rgba(108,99,255,0.08)' }} />
      <div className="orb" style={{ width: 400, height: 400, bottom: -150, right: -100, background: 'rgba(236,72,153,0.06)' }} />

      <div style={{ position: 'relative', zIndex: 1 }}>
        <Header />

        <main style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px 80px' }}>

          {/* ── Tab bar ── */}
          <div style={{
            background: 'var(--surface)',
            backdropFilter: 'blur(20px)',
            border: '1px solid var(--border)',
            borderRadius: 16,
            padding: 6,
            marginBottom: 24,
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 6,
          }}>
            {TABS.map(t => (
              <button
                key={t.id}
                className={`tab-btn${tab === t.id ? ' active' : ''}`}
                onClick={() => setTab(t.id)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 4,
                  padding: '12px 8px',
                  width: '100%',
                }}
              >
                <span style={{ fontSize: 22, lineHeight: 1 }}>{t.icon}</span>
                <span style={{ fontSize: 12, fontWeight: 700, lineHeight: 1.2, textAlign: 'center' }}>{t.label}</span>
                <span style={{
                  fontSize: 10,
                  color: tab === t.id ? 'var(--text2)' : 'var(--text3)',
                  fontFamily: 'DM Sans, sans-serif',
                  fontWeight: 400,
                  textAlign: 'center',
                  lineHeight: 1.2,
                }}>
                  {t.desc}
                </span>
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div key={tab} className="animate-in">
            {tab === 'images' && <ImageCompressor />}
            {tab === 'pdf'    && <PDFCompressor />}
            {tab === 'merge'  && <PDFMerger />}
          </div>
        </main>

        {/* Footer */}
        <footer style={{
          textAlign: 'center', padding: '24px',
          borderTop: '1px solid var(--border)',
          color: 'var(--text3)', fontSize: 12,
          position: 'relative', zIndex: 1,
        }}>
          <div style={{ fontFamily: 'Syne, sans-serif', fontWeight: 600, marginBottom: 6 }}>
            SafePDF — 100% Local Processing
          </div>
          <div style={{ lineHeight: 1.8 }}>
            Your files never leave your browser. Safe for Aadhaar cards, PAN cards, passports, voter IDs &amp; all sensitive documents.
            <br />
            Built with Next.js · pdf-lib · Canvas API
          </div>
        </footer>
      </div>
    </div>
  );
}