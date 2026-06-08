'use client';

import React, { useState, useRef, useCallback } from 'react';
import { mergePDFs, formatFileSize, getPDFPageCount } from '../utils/pdfCompressor';
import PreviewModal from './Previewmodal';

interface MergeFile {
  id: string;
  file: File;
  pageCount: number;
  size: number;
}

export default function PDFMerger() {
  const [files, setFiles] = useState<MergeFile[]>([]);
  const [dragging, setDragging] = useState(false);
  const [merging, setMerging] = useState(false);
  const [merged, setMerged] = useState<Blob | null>(null);
  const [mergedSize, setMergedSize] = useState(0);
  const [error, setError] = useState('');
  const [outputName, setOutputName] = useState('merged_document');
  const [showPreview, setShowPreview] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dragOverRef = useRef<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const addFiles = useCallback(async (newFiles: File[]) => {
    const pdfFiles = newFiles.filter(f => f.type === 'application/pdf' || f.name.endsWith('.pdf'));
    const items: MergeFile[] = await Promise.all(pdfFiles.map(async file => {
      const pageCount = await getPDFPageCount(file);
      return {
        id: Math.random().toString(36).slice(2),
        file,
        pageCount,
        size: file.size,
      };
    }));
    setFiles(prev => [...prev, ...items]);
    setMerged(null);
    setError('');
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
    setMerged(null);
  }, []);

  // Drag to reorder
  const handleDragStart = (id: string) => { dragOverRef.current = id; };
  const handleDragOver = (e: React.DragEvent, id: string) => {
    e.preventDefault();
    setDragOverId(id);
  };
  const handleDragEnd = () => {
    if (dragOverRef.current && dragOverId && dragOverRef.current !== dragOverId) {
      setFiles(prev => {
        const arr = [...prev];
        const fromIdx = arr.findIndex(f => f.id === dragOverRef.current);
        const toIdx = arr.findIndex(f => f.id === dragOverId);
        if (fromIdx >= 0 && toIdx >= 0) {
          const [item] = arr.splice(fromIdx, 1);
          arr.splice(toIdx, 0, item);
        }
        return arr;
      });
    }
    dragOverRef.current = null;
    setDragOverId(null);
    setMerged(null);
  };

  const moveUp = useCallback((id: string) => {
    setFiles(prev => {
      const arr = [...prev];
      const idx = arr.findIndex(f => f.id === id);
      if (idx > 0) [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
      return arr;
    });
    setMerged(null);
  }, []);

  const moveDown = useCallback((id: string) => {
    setFiles(prev => {
      const arr = [...prev];
      const idx = arr.findIndex(f => f.id === id);
      if (idx < arr.length - 1) [arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]];
      return arr;
    });
    setMerged(null);
  }, []);

  const merge = useCallback(async () => {
    if (files.length < 2) return;
    setMerging(true);
    setError('');
    setMerged(null);
    try {
      const blob = await mergePDFs(files.map(f => f.file));
      setMerged(blob);
      setMergedSize(blob.size);
    } catch (e: any) {
      setError(e.message);
    }
    setMerging(false);
  }, [files]);

  const download = useCallback(() => {
    if (!merged) return;
    const url = URL.createObjectURL(merged);
    const a = document.createElement('a');
    a.href = url;
    a.download = outputName.replace(/\.pdf$/, '') + '.pdf';
    a.click();
    URL.revokeObjectURL(url);
  }, [merged, outputName]);

  const totalPages = files.reduce((s, f) => s + f.pageCount, 0);
  const totalSize = files.reduce((s, f) => s + f.size, 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Preview Modal */}
      {showPreview && merged && (
        <PreviewModal
          type="pdf"
          blob={merged}
          fileName={outputName.replace(/\.pdf$/, '') + '.pdf'}
          pageCount={totalPages}
          compressedSize={mergedSize}
          onDownload={() => { download(); setShowPreview(false); }}
          onClose={() => setShowPreview(false)}
        />
      )}

      {/* Info header */}
      <div className="glass" style={{ borderRadius: 16, padding: '20px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ fontFamily: 'Syne, sans-serif', fontSize: 16, fontWeight: 700, marginBottom: 8 }}>
              Merge PDFs into One
            </div>
            <p style={{ fontSize: 13, color: 'var(--text3)', lineHeight: 1.6 }}>
              Drag PDFs into the list, reorder them by dragging rows, then hit Merge. The combined PDF is assembled locally — no uploads.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ textAlign: 'center', padding: '12px 16px', background: 'var(--surface3)', borderRadius: 12 }}>
              <div style={{ fontSize: 22, fontWeight: 700, fontFamily: 'Syne, sans-serif', color: 'var(--accent)' }}>{files.length}</div>
              <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>Files</div>
            </div>
            <div style={{ textAlign: 'center', padding: '12px 16px', background: 'var(--surface3)', borderRadius: 12 }}>
              <div style={{ fontSize: 22, fontWeight: 700, fontFamily: 'Syne, sans-serif', color: 'var(--accent)' }}>{totalPages}</div>
              <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>Pages</div>
            </div>
            <div style={{ textAlign: 'center', padding: '12px 16px', background: 'var(--surface3)', borderRadius: 12 }}>
              <div style={{ fontSize: 14, fontWeight: 700, fontFamily: 'Syne, sans-serif', color: 'var(--accent)' }}>{formatFileSize(totalSize)}</div>
              <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>Total</div>
            </div>
          </div>
        </div>
      </div>

      {/* Drop zone */}
      <div
        className={`drop-zone${dragging ? ' drag-over' : ''}`}
        style={{ padding: '28px 24px' }}
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        <input ref={inputRef} type="file" accept=".pdf,application/pdf" multiple onChange={handleFileInput} style={{ display: 'none' }} />
        <div style={{ fontSize: 32, marginBottom: 10 }}>📂</div>
        <div style={{ fontFamily: 'Syne, sans-serif', fontSize: 15, fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>
          {files.length > 0 ? 'Drop more PDFs to add them' : 'Drop PDFs here to start'}
        </div>
        <div style={{ fontSize: 13, color: 'var(--text3)' }}>or click to browse</div>
      </div>

      {/* File list */}
      {files.length > 0 && (
        <>
          <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: -8, fontFamily: 'Syne, sans-serif', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Drag rows to reorder ↕
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {files.map((item, idx) => (
              <div
                key={item.id}
                className="file-card"
                draggable
                onDragStart={() => handleDragStart(item.id)}
                onDragOver={e => handleDragOver(e, item.id)}
                onDragEnd={handleDragEnd}
                style={{
                  cursor: 'grab',
                  borderColor: dragOverId === item.id ? 'var(--accent)' : undefined,
                  background: dragOverId === item.id ? 'rgba(108,99,255,0.06)' : undefined,
                  transition: 'all 0.15s',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  {/* Drag handle / number */}
                  <div style={{
                    width: 32, height: 32, flexShrink: 0,
                    background: 'var(--surface3)', borderRadius: 8,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 13, fontWeight: 700, fontFamily: 'Syne, sans-serif',
                    color: 'var(--accent)', border: '1px solid var(--border2)',
                  }}>
                    {idx + 1}
                  </div>

                  <div style={{ fontSize: 20 }}>📄</div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.file.name}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>
                      {item.pageCount} page{item.pageCount !== 1 ? 's' : ''} · {formatFileSize(item.size)}
                    </div>
                  </div>

                  {/* Order controls */}
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button onClick={() => moveUp(item.id)} disabled={idx === 0} style={{
                      width: 28, height: 28, borderRadius: 6, border: '1px solid var(--border2)',
                      background: 'var(--surface3)', color: idx === 0 ? 'var(--text3)' : 'var(--text2)',
                      cursor: idx === 0 ? 'default' : 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>↑</button>
                    <button onClick={() => moveDown(item.id)} disabled={idx === files.length - 1} style={{
                      width: 28, height: 28, borderRadius: 6, border: '1px solid var(--border2)',
                      background: 'var(--surface3)', color: idx === files.length - 1 ? 'var(--text3)' : 'var(--text2)',
                      cursor: idx === files.length - 1 ? 'default' : 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>↓</button>
                  </div>
                  <button className="btn-danger" onClick={() => removeFile(item.id)}>✕</button>
                </div>
              </div>
            ))}
          </div>

          {/* Merge controls */}
          <div className="glass" style={{ borderRadius: 16, padding: '20px 24px' }}>
            <div style={{ display: 'flex', gap: 16, alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 200px' }}>
                <label style={{ display: 'block', fontSize: 12, color: 'var(--text3)', marginBottom: 8, fontFamily: 'Syne, sans-serif', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Output Filename
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 0 }}>
                  <input
                    type="text"
                    value={outputName}
                    onChange={e => setOutputName(e.target.value)}
                    style={{ borderRadius: '10px 0 0 10px', borderRight: 'none', flex: 1 }}
                  />
                  <div style={{
                    padding: '10px 14px', borderRadius: '0 10px 10px 0',
                    background: 'var(--surface3)', border: '1px solid var(--border2)',
                    borderLeft: 'none', color: 'var(--text3)', fontSize: 14,
                  }}>
                    .pdf
                  </div>
                </div>
              </div>

              <button
                className="btn-primary"
                onClick={merge}
                disabled={merging || files.length < 2}
                style={{ padding: '12px 32px', fontSize: 15 }}
              >
                {merging ? (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="spinning" style={{ display: 'inline-block', width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%' }} />
                    Merging...
                  </span>
                ) : `🔗 Merge ${files.length} PDFs`}
              </button>
            </div>

            {files.length < 2 && (
              <div style={{ marginTop: 12, fontSize: 12, color: 'var(--text3)' }}>
                Add at least 2 PDF files to merge
              </div>
            )}
          </div>

          {/* Error */}
          {error && (
            <div style={{
              padding: '14px 18px', borderRadius: 12, background: 'rgba(255,101,132,0.08)',
              border: '1px solid rgba(255,101,132,0.25)', color: 'var(--accent2)', fontSize: 13,
            }}>
              ✕ {error}
            </div>
          )}

          {/* Success */}
          {merged && (
            <div className="animate-in" style={{
              padding: '20px 24px', borderRadius: 16,
              background: 'rgba(67,233,123,0.06)', border: '1px solid rgba(67,233,123,0.25)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
                <div>
                  <div style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: 16, color: 'var(--accent3)', marginBottom: 6 }}>
                    ✓ Merged successfully!
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text2)' }}>
                    {files.length} PDFs · {totalPages} pages · {formatFileSize(mergedSize)}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    className="btn-secondary"
                    onClick={() => setShowPreview(true)}
                    style={{ padding: '12px 20px' }}
                  >
                    👁 Preview
                  </button>
                  <button className="btn-primary" onClick={download} style={{ padding: '12px 28px' }}>
                    ↓ Download {outputName}.pdf
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}