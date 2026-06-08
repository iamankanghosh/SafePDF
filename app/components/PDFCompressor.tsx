'use client';

import React, { useState, useRef, useCallback } from 'react';
import { compressPDF, formatFileSize, getPDFPageCount } from '../utils/pdfCompressor';
import PreviewModal from './Previewmodal';

interface FileItem {
  id: string;
  file: File;
  pageCount: number;
  status: 'idle' | 'compressing' | 'done' | 'error';
  originalSize: number;
  compressedSize?: number;
  compressionRatio?: number;
  compressedBlob?: Blob;
  error?: string;
}

const TARGET_SIZE_PRESETS = [
  { label: 'Auto', value: 0 },
  { label: '50 KB', value: 50 },
  { label: '100 KB', value: 100 },
  { label: '200 KB', value: 200 },
  { label: '300 KB', value: 300 },
  { label: '500 KB', value: 500 },
  { label: '1 MB', value: 1024 },
  { label: '2 MB', value: 2048 },
  { label: 'Custom', value: -1 },
];

export default function PDFCompressor() {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [dragging, setDragging] = useState(false);
  const [targetSizePreset, setTargetSizePreset] = useState(0);
  const [customSizeKB, setCustomSizeKB] = useState('');
  const [imageQuality, setImageQuality] = useState(70);
  const [removeMetadata, setRemoveMetadata] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [previewItem, setPreviewItem] = useState<FileItem | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const effectiveTargetSize = targetSizePreset === -1
    ? parseInt(customSizeKB) || 0
    : targetSizePreset;

  const addFiles = useCallback(async (newFiles: File[]) => {
    const pdfFiles = newFiles.filter(f => f.type === 'application/pdf' || f.name.endsWith('.pdf'));
    const items: FileItem[] = await Promise.all(pdfFiles.map(async file => {
      const pageCount = await getPDFPageCount(file);
      return {
        id: Math.random().toString(36).slice(2),
        file,
        pageCount,
        status: 'idle' as const,
        originalSize: file.size,
      };
    }));
    setFiles(prev => [...prev, ...items]);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    addFiles(Array.from(e.dataTransfer.files));
  }, [addFiles]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) addFiles(Array.from(e.target.files));
    e.target.value = '';
  }, [addFiles]);

  const removeFile = useCallback((id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  }, []);

  const compressAll = useCallback(async () => {
    const idleFiles = files.filter(f => f.status === 'idle');
    if (!idleFiles.length) return;

    setProcessing(true);
    setFiles(prev => prev.map(f =>
      f.status === 'idle' ? { ...f, status: 'compressing' } : f
    ));

    for (const item of idleFiles) {
      try {
        const result = await compressPDF(item.file, {
          targetSizeKB: effectiveTargetSize || undefined,
          imageQuality: imageQuality / 100,
          removeMetadata,
        });
        setFiles(prev => prev.map(f =>
          f.id === item.id ? {
            ...f,
            status: 'done',
            compressedSize: result.compressedSize,
            compressionRatio: result.compressionRatio,
            compressedBlob: result.blob,
          } : f
        ));
      } catch (e: any) {
        setFiles(prev => prev.map(f =>
          f.id === item.id ? { ...f, status: 'error', error: e.message } : f
        ));
      }
    }
    setProcessing(false);
  }, [files, effectiveTargetSize, imageQuality, removeMetadata]);

  const downloadFile = useCallback((item: FileItem) => {
    if (!item.compressedBlob) return;
    const url = URL.createObjectURL(item.compressedBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = item.file.name.replace('.pdf', '_compressed.pdf');
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const downloadAll = useCallback(() => {
    files.filter(f => f.status === 'done').forEach(downloadFile);
  }, [files, downloadFile]);

  const clearAll = useCallback(() => setFiles([]), []);

  const doneCount = files.filter(f => f.status === 'done').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Preview Modal */}
      {previewItem && previewItem.compressedBlob && (
        <PreviewModal
          type="pdf"
          blob={previewItem.compressedBlob}
          fileName={previewItem.file.name.replace('.pdf', '_compressed.pdf')}
          pageCount={previewItem.pageCount}
          originalSize={previewItem.originalSize}
          compressedSize={previewItem.compressedSize}
          compressionRatio={previewItem.compressionRatio}
          onDownload={() => { downloadFile(previewItem); setPreviewItem(null); }}
          onClose={() => setPreviewItem(null)}
        />
      )}

      {/* Settings */}
      <div className="glass" style={{ borderRadius: 16, padding: '20px 24px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
          {/* Target Size */}
          <div style={{ flex: '1 1 300px', minWidth: 0 }}>
            <label style={{ display: 'block', fontSize: 12, color: 'var(--text3)', marginBottom: 8, fontFamily: 'Syne, sans-serif', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Target File Size
            </label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {TARGET_SIZE_PRESETS.map(p => (
                <button
                  key={p.value}
                  onClick={() => setTargetSizePreset(p.value)}
                  style={{
                    padding: '7px 14px', borderRadius: 8, border: '1px solid',
                    borderColor: targetSizePreset === p.value ? 'var(--accent)' : 'var(--border2)',
                    background: targetSizePreset === p.value ? 'rgba(108,99,255,0.15)' : 'var(--surface3)',
                    color: targetSizePreset === p.value ? 'var(--accent)' : 'var(--text2)',
                    fontSize: 12, fontFamily: 'Syne, sans-serif', fontWeight: 600,
                    cursor: 'pointer', transition: 'all 0.15s', whiteSpace: 'nowrap',
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
            {targetSizePreset === -1 && (
              <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="number"
                  value={customSizeKB}
                  onChange={e => setCustomSizeKB(e.target.value)}
                  placeholder="e.g. 150"
                  style={{ width: 120 }}
                />
                <span style={{ fontSize: 13, color: 'var(--text3)' }}>KB</span>
              </div>
            )}
          </div>

          {/* Image quality inside PDF */}
          <div style={{ flex: '0 0 200px' }}>
            <label style={{ display: 'block', fontSize: 12, color: 'var(--text3)', marginBottom: 8, fontFamily: 'Syne, sans-serif', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Image Quality — {imageQuality}%
            </label>
            <input type="range" min="10" max="100" value={imageQuality}
              onChange={e => setImageQuality(parseInt(e.target.value))}
              style={{ width: '100%' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
              <span style={{ fontSize: 10, color: 'var(--text3)' }}>Smallest</span>
              <span style={{ fontSize: 10, color: 'var(--text3)' }}>Best</span>
            </div>
          </div>

          {/* Toggle: Remove metadata */}
          <div style={{ flex: '0 0 auto' }}>
            <label style={{ display: 'block', fontSize: 12, color: 'var(--text3)', marginBottom: 8, fontFamily: 'Syne, sans-serif', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Strip Metadata
            </label>
            <div
              onClick={() => setRemoveMetadata(!removeMetadata)}
              style={{
                display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer',
                background: 'var(--surface3)', borderRadius: 10, padding: '10px 14px',
                border: '1px solid var(--border2)',
              }}
            >
              <div style={{
                width: 36, height: 20, borderRadius: 10,
                background: removeMetadata ? 'var(--accent)' : 'var(--surface)',
                position: 'relative', transition: 'background 0.2s',
              }}>
                <div style={{
                  position: 'absolute', top: 2, left: removeMetadata ? 18 : 2,
                  width: 16, height: 16, borderRadius: '50%', background: 'white',
                  transition: 'left 0.2s',
                }} />
              </div>
              <span style={{ fontSize: 13, color: 'var(--text2)' }}>
                {removeMetadata ? 'Enabled' : 'Disabled'}
              </span>
            </div>
          </div>
        </div>

        {/* Privacy note */}
        <div style={{
          marginTop: 16, padding: '10px 14px', borderRadius: 10,
          background: 'rgba(67,233,123,0.06)', border: '1px solid rgba(67,233,123,0.15)',
          fontSize: 12, color: 'var(--accent3)', display: 'flex', alignItems: 'center', gap: 8,
        }}>
          🔒 Your PDFs are processed entirely in-browser. Aadhaar, Passport, PAN cards — nothing leaves your device.
        </div>
      </div>

      {/* Drop Zone */}
      {files.length === 0 && (
        <div
          className={`drop-zone${dragging ? ' drag-over' : ''}`}
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
        >
          <input ref={inputRef} type="file" accept=".pdf,application/pdf" multiple onChange={handleFileInput} style={{ display: 'none' }} />
          <div style={{ fontSize: 48, marginBottom: 16 }}>📄</div>
          <div style={{ fontFamily: 'Syne, sans-serif', fontSize: 18, fontWeight: 700, color: 'var(--text)', marginBottom: 8 }}>
            Drop PDF files here
          </div>
          <div style={{ fontSize: 14, color: 'var(--text3)', marginBottom: 20 }}>
            Multiple PDFs — any size
          </div>
          <button className="btn-primary">Browse PDFs</button>
        </div>
      )}

      {/* File List */}
      {files.length > 0 && (
        <>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button className="btn-primary" onClick={compressAll} disabled={processing || !files.some(f => f.status === 'idle')}>
                {processing ? (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="spinning" style={{ display: 'inline-block', width: 14, height: 14, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%' }} />
                    Compressing...
                  </span>
                ) : `⚡ Compress All (${files.filter(f => f.status === 'idle').length})`}
              </button>
              <button className="btn-secondary" onClick={() => inputRef.current?.click()}>+ Add More</button>
              {doneCount > 0 && (
                <button className="btn-secondary" onClick={downloadAll} style={{ color: 'var(--accent3)', borderColor: 'rgba(67,233,123,0.3)' }}>
                  ↓ Download All ({doneCount})
                </button>
              )}
            </div>
            <button className="btn-danger" onClick={clearAll}>Clear All</button>
          </div>

          <input ref={inputRef} type="file" accept=".pdf" multiple onChange={handleFileInput} style={{ display: 'none' }} />

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {files.map(item => (
              <div key={item.id} className="file-card animate-in">
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                  {/* PDF icon */}
                  <div style={{
                    width: 48, height: 48, borderRadius: 12, flexShrink: 0,
                    background: 'rgba(255,101,132,0.12)',
                    border: '1px solid rgba(255,101,132,0.25)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 22,
                  }}>
                    📄
                  </div>

                  {/* Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text)', marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.file.name}
                    </div>
                    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 12, color: 'var(--text3)' }}>{item.pageCount} page{item.pageCount !== 1 ? 's' : ''}</span>
                      <span style={{ fontSize: 12, color: 'var(--text3)' }}>{formatFileSize(item.originalSize)}</span>
                      {item.compressedSize !== undefined && (
                        <span style={{ fontSize: 12, color: 'var(--accent3)', fontWeight: 600 }}>
                          → {formatFileSize(item.compressedSize)}
                          {item.compressionRatio !== undefined && (
                            <span style={{ color: 'var(--text3)', fontWeight: 400, marginLeft: 4 }}>
                              ({item.compressionRatio > 0 ? `-${item.compressionRatio.toFixed(0)}%` : 'same'})
                            </span>
                          )}
                        </span>
                      )}
                    </div>
                    {item.error && (
                      <div style={{ fontSize: 11, color: 'var(--accent2)', marginTop: 4 }}>✕ {item.error}</div>
                    )}
                    {item.status === 'done' && item.compressionRatio !== undefined && (
                      <div style={{ marginTop: 8 }}>
                        <div className="progress-bar" style={{ width: 200 }}>
                          <div className="progress-fill" style={{ width: `${Math.max(0, item.compressionRatio)}%` }} />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Status / Actions */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                    {item.status === 'compressing' && (
                      <div className="spinning" style={{ width: 20, height: 20, border: '2px solid rgba(255,255,255,0.1)', borderTopColor: 'var(--accent)', borderRadius: '50%' }} />
                    )}
                    {item.status === 'idle' && (
                      <span className="badge badge-gray">Queued</span>
                    )}
                    {item.status === 'done' && (
                      <>
                        <span className="badge badge-green">✓ Done</span>
                        <button
                          className="btn-secondary"
                          style={{ padding: '8px 14px', fontSize: 12 }}
                          onClick={() => setPreviewItem(item)}
                        >
                          👁 Preview
                        </button>
                        <button className="btn-primary" style={{ padding: '8px 16px', fontSize: 12 }} onClick={() => downloadFile(item)}>
                          ↓ Save
                        </button>
                      </>
                    )}
                    {item.status === 'error' && (
                      <span className="badge badge-red">✕ Error</span>
                    )}
                    <button className="btn-danger" onClick={() => removeFile(item.id)}>✕</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}