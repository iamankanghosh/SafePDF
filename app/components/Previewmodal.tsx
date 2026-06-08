'use client';

import React, { useState, useEffect, useRef } from 'react';

interface ImagePreviewProps {
  type: 'image';
  originalSrc: string;
  compressedBlob: Blob;
  originalSize: number;
  compressedSize: number;
  compressionRatio: number;
  fileName: string;
  onDownload: () => void;
  onClose: () => void;
}

interface PDFPreviewProps {
  type: 'pdf';
  blob: Blob;
  fileName: string;
  pageCount: number;
  originalSize?: number;
  compressedSize?: number;
  compressionRatio?: number;
  onDownload: () => void;
  onClose: () => void;
}

type PreviewModalProps = ImagePreviewProps | PDFPreviewProps;

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/* ─── Image Before/After Slider ─── */
function ImageCompareSlider({ originalSrc, compressedSrc }: { originalSrc: string; compressedSrc: string }) {
  const [sliderPos, setSliderPos] = useState(50);
  const [dragging, setDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const updatePos = (clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const pct = Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
    setSliderPos(pct);
  };

  useEffect(() => {
    const onMove = (e: MouseEvent | TouchEvent) => {
      if (!dragging) return;
      const x = 'touches' in e ? e.touches[0].clientX : e.clientX;
      updatePos(x);
    };
    const onUp = () => setDragging(false);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchmove', onMove);
    window.addEventListener('touchend', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onUp);
    };
  }, [dragging]);

  return (
    <div
      ref={containerRef}
      style={{ position: 'relative', width: '100%', aspectRatio: '4/3', overflow: 'hidden', borderRadius: 12, cursor: 'ew-resize', userSelect: 'none', background: '#111' }}
      onMouseDown={e => { setDragging(true); updatePos(e.clientX); }}
      onTouchStart={e => { setDragging(true); updatePos(e.touches[0].clientX); }}
    >
      {/* Compressed (right side / full) */}
      <img src={compressedSrc} alt="Compressed" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }} />

      {/* Original (left side / clipped) */}
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', width: `${sliderPos}%` }}>
        <img src={originalSrc} alt="Original" style={{ position: 'absolute', inset: 0, width: `${10000 / sliderPos}%`, maxWidth: 'none', height: '100%', objectFit: 'contain' }} />
      </div>

      {/* Divider */}
      <div style={{
        position: 'absolute', top: 0, bottom: 0,
        left: `${sliderPos}%`, transform: 'translateX(-50%)',
        width: 3, background: 'white',
        boxShadow: '0 0 12px rgba(0,0,0,0.8)',
        pointerEvents: 'none',
      }}>
        <div style={{
          position: 'absolute', top: '50%', left: '50%',
          transform: 'translate(-50%, -50%)',
          width: 36, height: 36, borderRadius: '50%',
          background: 'white',
          boxShadow: '0 2px 16px rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 14, color: '#333', fontWeight: 700,
          pointerEvents: 'none',
        }}>
          ↔
        </div>
      </div>

      {/* Labels */}
      <div style={{ position: 'absolute', top: 10, left: 12, background: 'rgba(0,0,0,0.7)', color: '#fff', fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 6, fontFamily: 'Syne, sans-serif', letterSpacing: '0.5px', pointerEvents: 'none' }}>ORIGINAL</div>
      <div style={{ position: 'absolute', top: 10, right: 12, background: 'rgba(108,99,255,0.85)', color: '#fff', fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 6, fontFamily: 'Syne, sans-serif', letterSpacing: '0.5px', pointerEvents: 'none' }}>COMPRESSED</div>
    </div>
  );
}

/* ─── PDF Page Previewer ─── */
function PDFPagePreviewer({ blob, pageCount }: { blob: Blob; pageCount: number }) {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageDataUrls, setPageDataUrls] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;

    const renderPage = async (pageNum: number) => {
      if (pageDataUrls[pageNum]) return;
      setLoading(true);

      try {
        let pdfjsLib = (window as any).pdfjsLib;
        if (!pdfjsLib) {
          await new Promise<void>((res, rej) => {
            const s = document.createElement('script');
            s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
            s.onload = () => {
              pdfjsLib = (window as any).pdfjsLib;
              if (pdfjsLib) pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
              res();
            };
            s.onerror = rej;
            document.head.appendChild(s);
          });
        }

        const arrayBuffer = await blob.arrayBuffer();
        const data = new Uint8Array(arrayBuffer);
        const pdf = await pdfjsLib.getDocument({ data }).promise;
        const page = await pdf.getPage(pageNum);
        const viewport = page.getViewport({ scale: 2.0 });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d')!;
        await page.render({ canvasContext: ctx, viewport }).promise;
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        if (!cancelled) {
          setPageDataUrls(prev => ({ ...prev, [pageNum]: dataUrl }));
          setLoading(false);
        }
      } catch {
        if (!cancelled) setLoading(false);
      }
    };

    renderPage(currentPage);
    return () => { cancelled = true; };
  }, [currentPage, blob]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
      {/* Page display */}
      <div style={{ width: '100%', background: '#1a1a2e', borderRadius: 12, overflow: 'hidden', minHeight: 520, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
        {loading && !pageDataUrls[currentPage] ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
            <div className="spinning" style={{ width: 32, height: 32, border: '3px solid rgba(255,255,255,0.1)', borderTopColor: 'var(--accent)', borderRadius: '50%' }} />
            <span style={{ fontSize: 13, color: 'var(--text3)' }}>Rendering page {currentPage}...</span>
          </div>
        ) : pageDataUrls[currentPage] ? (
          <img src={pageDataUrls[currentPage]} alt={`Page ${currentPage}`} style={{ maxWidth: '100%', maxHeight: 700, width: '100%', objectFit: 'contain', display: 'block', borderRadius: 4 }} />
        ) : (
          <span style={{ color: 'var(--text3)', fontSize: 13 }}>Failed to render page</span>
        )}
      </div>

      {/* Navigation */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button
          onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
          disabled={currentPage === 1}
          style={{
            width: 36, height: 36, borderRadius: 8, border: '1px solid var(--border2)',
            background: 'var(--surface3)', color: currentPage === 1 ? 'var(--text3)' : 'var(--text)',
            cursor: currentPage === 1 ? 'default' : 'pointer', fontSize: 16,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >←</button>

        {/* Page pills */}
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center', maxWidth: 320 }}>
          {Array.from({ length: Math.min(pageCount, 10) }, (_, i) => {
            const pg = i + 1;
            const isActive = pg === currentPage;
            return (
              <button
                key={pg}
                onClick={() => setCurrentPage(pg)}
                style={{
                  width: 30, height: 30, borderRadius: 6, border: '1px solid',
                  borderColor: isActive ? 'var(--accent)' : 'var(--border2)',
                  background: isActive ? 'rgba(108,99,255,0.2)' : 'var(--surface3)',
                  color: isActive ? 'var(--accent)' : 'var(--text2)',
                  cursor: 'pointer', fontSize: 12, fontWeight: isActive ? 700 : 400,
                  fontFamily: 'Syne, sans-serif',
                  transition: 'all 0.15s',
                }}
              >{pg}</button>
            );
          })}
          {pageCount > 10 && (
            <span style={{ fontSize: 12, color: 'var(--text3)' }}>+{pageCount - 10} more</span>
          )}
        </div>

        <button
          onClick={() => setCurrentPage(p => Math.min(pageCount, p + 1))}
          disabled={currentPage === pageCount}
          style={{
            width: 36, height: 36, borderRadius: 8, border: '1px solid var(--border2)',
            background: 'var(--surface3)', color: currentPage === pageCount ? 'var(--text3)' : 'var(--text)',
            cursor: currentPage === pageCount ? 'default' : 'pointer', fontSize: 16,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >→</button>
      </div>

      <div style={{ fontSize: 12, color: 'var(--text3)' }}>
        Page {currentPage} of {pageCount}
      </div>
    </div>
  );
}

/* ─── Main Modal ─── */
export default function PreviewModal(props: PreviewModalProps) {
  const [compressedSrc, setCompressedSrc] = useState<string | null>(null);

  useEffect(() => {
    if (props.type === 'image') {
      const url = URL.createObjectURL(props.compressedBlob);
      setCompressedSrc(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [props]);

  // Close on backdrop click
  const handleBackdrop = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) props.onClose();
  };

  return (
    <div
      onClick={handleBackdrop}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'rgba(0,0,0,0.75)',
        backdropFilter: 'blur(8px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 20,
        animation: 'fadeIn 0.15s ease',
      }}
    >
      <div
        style={{
          width: '100%', maxWidth: 900,
          background: 'var(--surface2)',
          border: '1px solid var(--border)',
          borderRadius: 20,
          overflow: 'hidden',
          boxShadow: '0 24px 80px rgba(0,0,0,0.6)',
          animation: 'slideUp 0.2s ease',
          maxHeight: '95vh',
          display: 'flex', flexDirection: 'column',
        }}
      >
        {/* Header */}
        <div style={{
          padding: '18px 24px',
          borderBottom: '1px solid var(--border2)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 20 }}>{props.type === 'image' ? '🖼️' : '📄'}</span>
            <div>
              <div style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: 15, color: 'var(--text)', maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {props.fileName}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>
                {props.type === 'image' ? 'Drag the slider to compare before & after' : `${props.pageCount} pages — click to preview each`}
              </div>
            </div>
          </div>
          <button
            onClick={props.onClose}
            style={{
              width: 32, height: 32, borderRadius: 8,
              border: '1px solid var(--border2)',
              background: 'var(--surface3)',
              color: 'var(--text2)', cursor: 'pointer', fontSize: 16,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >✕</button>
        </div>

        {/* Stats bar */}
        {(props.originalSize || props.compressedSize) && (
          <div style={{
            padding: '12px 24px',
            borderBottom: '1px solid var(--border2)',
            background: 'var(--surface3)',
            display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap',
            flexShrink: 0,
          }}>
            {props.originalSize && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 11, color: 'var(--text3)', fontFamily: 'Syne, sans-serif', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Before</span>
                <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text2)' }}>{formatFileSize(props.originalSize)}</span>
              </div>
            )}
            {props.originalSize && props.compressedSize && (
              <div style={{ color: 'var(--text3)', fontSize: 16 }}>→</div>
            )}
            {props.compressedSize && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 11, color: 'var(--text3)', fontFamily: 'Syne, sans-serif', textTransform: 'uppercase', letterSpacing: '0.5px' }}>After</span>
                <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--accent3)' }}>{formatFileSize(props.compressedSize)}</span>
              </div>
            )}
            {props.compressionRatio !== undefined && props.compressionRatio > 0 && (
              <div style={{
                marginLeft: 'auto',
                background: 'rgba(67,233,123,0.12)',
                border: '1px solid rgba(67,233,123,0.25)',
                borderRadius: 8, padding: '4px 12px',
                fontSize: 13, fontWeight: 700, color: 'var(--accent3)',
                fontFamily: 'Syne, sans-serif',
              }}>
                -{props.compressionRatio.toFixed(0)}% smaller
              </div>
            )}
          </div>
        )}

        {/* Content */}
        <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1 }}>
          {props.type === 'image' && compressedSrc ? (
            <ImageCompareSlider
              originalSrc={props.originalSrc}
              compressedSrc={compressedSrc}
            />
          ) : props.type === 'pdf' ? (
            <PDFPagePreviewer blob={props.blob} pageCount={props.pageCount} />
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200 }}>
              <div className="spinning" style={{ width: 32, height: 32, border: '3px solid rgba(255,255,255,0.1)', borderTopColor: 'var(--accent)', borderRadius: '50%' }} />
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: '16px 24px',
          borderTop: '1px solid var(--border2)',
          display: 'flex', gap: 10, justifyContent: 'flex-end',
          flexShrink: 0,
          background: 'var(--surface3)',
        }}>
          <button className="btn-secondary" onClick={props.onClose} style={{ padding: '10px 20px' }}>
            Close
          </button>
          <button className="btn-primary" onClick={props.onDownload} style={{ padding: '10px 24px' }}>
            ↓ Download
          </button>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes slideUp { from { transform: translateY(20px); opacity: 0 } to { transform: translateY(0); opacity: 1 } }
      `}</style>
    </div>
  );
}