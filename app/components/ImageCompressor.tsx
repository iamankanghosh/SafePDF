'use client';

import React, { useState, useRef, useCallback } from 'react';
import { compressImage, formatFileSize, CompressionResult } from '../utils/imageCompressor';
import PreviewModal from './Previewmodal';

interface FileItem {
  id: string;
  file: File;
  preview: string;
  status: 'idle' | 'compressing' | 'done' | 'error';
  result?: CompressionResult;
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

export default function ImageCompressor() {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [dragging, setDragging] = useState(false);
  const [quality, setQuality] = useState(80);
  const [targetSizePreset, setTargetSizePreset] = useState(0);
  const [customSizeKB, setCustomSizeKB] = useState('');
  const [outputFormat, setOutputFormat] = useState<'jpeg' | 'webp' | 'png'>('jpeg');
  const [maxWidth, setMaxWidth] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [previewItem, setPreviewItem] = useState<FileItem | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const effectiveTargetSize = targetSizePreset === -1
    ? parseInt(customSizeKB) || 0
    : targetSizePreset;

  const addFiles = useCallback((newFiles: File[]) => {
    const imageFiles = newFiles.filter(f => f.type.startsWith('image/'));
    const items: FileItem[] = imageFiles.map(file => ({
      id: Math.random().toString(36).slice(2),
      file,
      preview: URL.createObjectURL(file),
      status: 'idle',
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
    setFiles(prev => {
      const item = prev.find(f => f.id === id);
      if (item) URL.revokeObjectURL(item.preview);
      return prev.filter(f => f.id !== id);
    });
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
        const result = await compressImage(item.file, {
          targetSizeKB: effectiveTargetSize || undefined,
          quality: quality / 100,
          maxWidth: maxWidth || undefined,
          maxHeight: maxWidth || undefined,
          format: outputFormat,
        });
        setFiles(prev => prev.map(f =>
          f.id === item.id ? { ...f, status: 'done', result } : f
        ));
      } catch (e: any) {
        setFiles(prev => prev.map(f =>
          f.id === item.id ? { ...f, status: 'error', error: e.message } : f
        ));
      }
    }
    setProcessing(false);
  }, [files, effectiveTargetSize, quality, maxWidth, outputFormat]);

  const downloadFile = useCallback((item: FileItem) => {
    if (!item.result) return;
    const url = URL.createObjectURL(item.result.blob);
    const a = document.createElement('a');
    a.href = url;
    const ext = outputFormat === 'jpeg' ? 'jpg' : outputFormat;
    a.download = item.file.name.replace(/\.[^.]+$/, '') + `_compressed.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  }, [outputFormat]);

  const downloadAll = useCallback(() => {
    files.filter(f => f.status === 'done').forEach(downloadFile);
  }, [files, downloadFile]);

  const clearAll = useCallback(() => {
    files.forEach(f => URL.revokeObjectURL(f.preview));
    setFiles([]);
  }, [files]);

  const doneCount = files.filter(f => f.status === 'done').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Preview Modal */}
      {previewItem && previewItem.result && (
        <PreviewModal
          type="image"
          originalSrc={previewItem.preview}
          compressedBlob={previewItem.result.blob}
          originalSize={previewItem.result.originalSize}
          compressedSize={previewItem.result.compressedSize}
          compressionRatio={previewItem.result.compressionRatio}
          fileName={previewItem.file.name}
          onDownload={() => { downloadFile(previewItem); setPreviewItem(null); }}
          onClose={() => setPreviewItem(null)}
        />
      )}

      {/* Settings bar */}
      <div className="glass" style={{ borderRadius: 16, padding: '20px 24px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-end' }}>
          {/* Target Size */}
          <div style={{ flex: '1 1 200px', minWidth: 0 }}>
            <label style={{ display: 'block', fontSize: 12, color: 'var(--text3)', marginBottom: 8, fontFamily: 'Syne, sans-serif', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Target Size
            </label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {TARGET_SIZE_PRESETS.map(p => (
                <button
                  key={p.value}
                  onClick={() => setTargetSizePreset(p.value)}
                  style={{
                    padding: '7px 14px',
                    borderRadius: 8,
                    border: '1px solid',
                    borderColor: targetSizePreset === p.value ? 'var(--accent)' : 'var(--border2)',
                    background: targetSizePreset === p.value ? 'rgba(108,99,255,0.15)' : 'var(--surface3)',
                    color: targetSizePreset === p.value ? 'var(--accent)' : 'var(--text2)',
                    fontSize: 12,
                    fontFamily: 'Syne, sans-serif',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.15s',
                    whiteSpace: 'nowrap',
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

          {/* Quality (only when no target size) */}
          {!effectiveTargetSize && (
            <div style={{ flex: '0 0 200px' }}>
              <label style={{ display: 'block', fontSize: 12, color: 'var(--text3)', marginBottom: 8, fontFamily: 'Syne, sans-serif', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Quality — {quality}%
              </label>
              <input type="range" min="10" max="100" value={quality}
                onChange={e => setQuality(parseInt(e.target.value))}
                style={{ width: '100%' }} />
            </div>
          )}

          {/* Format */}
          <div style={{ flex: '0 0 140px' }}>
            <label style={{ display: 'block', fontSize: 12, color: 'var(--text3)', marginBottom: 8, fontFamily: 'Syne, sans-serif', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Output Format
            </label>
            <select value={outputFormat} onChange={e => setOutputFormat(e.target.value as any)} style={{ width: '100%' }}>
              <option value="jpeg">JPEG</option>
              <option value="webp">WebP</option>
              <option value="png">PNG</option>
            </select>
          </div>

          {/* Max dimension */}
          <div style={{ flex: '0 0 160px' }}>
            <label style={{ display: 'block', fontSize: 12, color: 'var(--text3)', marginBottom: 8, fontFamily: 'Syne, sans-serif', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Max Dimension (px)
            </label>
            <select value={maxWidth} onChange={e => setMaxWidth(parseInt(e.target.value))} style={{ width: '100%' }}>
              <option value={0}>Original</option>
              <option value={3840}>3840 (4K)</option>
              <option value={1920}>1920 (FHD)</option>
              <option value={1280}>1280 (HD)</option>
              <option value={800}>800</option>
              <option value={600}>600</option>
              <option value={400}>400</option>
            </select>
          </div>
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
          <input ref={inputRef} type="file" accept="image/*" multiple onChange={handleFileInput} style={{ display: 'none' }} />
          <div style={{ fontSize: 48, marginBottom: 16 }}>🖼️</div>
          <div style={{ fontFamily: 'Syne, sans-serif', fontSize: 18, fontWeight: 700, color: 'var(--text)', marginBottom: 8 }}>
            Drop images here
          </div>
          <div style={{ fontSize: 14, color: 'var(--text3)', marginBottom: 20 }}>
            JPEG, PNG, WebP, GIF, BMP — any size
          </div>
          <button className="btn-primary">Browse Files</button>
        </div>
      )}

      {/* File List */}
      {files.length > 0 && (
        <>
          {/* Actions */}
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

          <input ref={inputRef} type="file" accept="image/*" multiple onChange={handleFileInput} style={{ display: 'none' }} />

          {/* Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
            {files.map(item => (
              <div key={item.id} className="file-card animate-in">
                {/* Preview */}
                <div style={{ position: 'relative', borderRadius: 10, overflow: 'hidden', aspectRatio: '16/9', background: 'var(--surface)', marginBottom: 12 }}>
                  <img src={item.preview} alt={item.file.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  {item.status === 'compressing' && (
                    <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <div className="spinning" style={{ width: 28, height: 28, border: '3px solid rgba(255,255,255,0.2)', borderTopColor: 'var(--accent)', borderRadius: '50%' }} />
                    </div>
                  )}
                  {item.status === 'done' && (
                    <>
                      <div style={{ position: 'absolute', top: 8, right: 8, background: 'rgba(67,233,123,0.9)', borderRadius: 8, padding: '4px 8px', fontSize: 11, fontWeight: 700, color: '#000', fontFamily: 'Syne, sans-serif' }}>
                        ✓ DONE
                      </div>
                      {/* Preview overlay button on hover */}
                      <button
                        onClick={() => setPreviewItem(item)}
                        style={{
                          position: 'absolute', inset: 0, background: 'rgba(0,0,0,0)',
                          border: 'none', cursor: 'pointer', display: 'flex',
                          alignItems: 'center', justifyContent: 'center',
                          opacity: 0, transition: 'opacity 0.2s',
                          fontSize: 13, color: 'white', fontFamily: 'Syne, sans-serif',
                          fontWeight: 700, gap: 6,
                        }}
                        onMouseEnter={e => {
                          (e.currentTarget as HTMLButtonElement).style.opacity = '1';
                          (e.currentTarget as HTMLButtonElement).style.background = 'rgba(0,0,0,0.5)';
                        }}
                        onMouseLeave={e => {
                          (e.currentTarget as HTMLButtonElement).style.opacity = '0';
                          (e.currentTarget as HTMLButtonElement).style.background = 'rgba(0,0,0,0)';
                        }}
                      >
                        <span style={{ fontSize: 18 }}>↔</span> Compare
                      </button>
                    </>
                  )}
                </div>

                {/* Info */}
                <div style={{ marginBottom: 10 }}>
                  <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text)', marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.file.name}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 12, color: 'var(--text3)' }}>{formatFileSize(item.file.size)}</span>
                    {item.result && (
                      <span style={{ fontSize: 12, color: 'var(--accent3)', fontWeight: 600 }}>
                        → {formatFileSize(item.result.compressedSize)}
                        <span style={{ color: 'var(--text3)', fontWeight: 400, marginLeft: 4 }}>
                          ({item.result.compressionRatio > 0 ? `-${item.result.compressionRatio.toFixed(0)}%` : 'same'})
                        </span>
                      </span>
                    )}
                  </div>
                  {item.error && (
                    <div style={{ fontSize: 11, color: 'var(--accent2)', marginTop: 4 }}>✕ {item.error}</div>
                  )}
                </div>

                {/* Saving bar */}
                {item.result && (
                  <div style={{ marginBottom: 10 }}>
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: `${Math.max(0, item.result.compressionRatio)}%` }} />
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div style={{ display: 'flex', gap: 8 }}>
                  {item.status === 'done' && (
                    <>
                      <button
                        className="btn-secondary"
                        style={{ flex: 1, padding: '8px 12px', fontSize: 12 }}
                        onClick={() => setPreviewItem(item)}
                      >
                        ↔ Preview
                      </button>
                      <button className="btn-primary" style={{ flex: 1, padding: '8px 12px', fontSize: 12 }} onClick={() => downloadFile(item)}>
                        ↓ Download
                      </button>
                    </>
                  )}
                  <button className="btn-danger" onClick={() => removeFile(item.id)}>✕</button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}