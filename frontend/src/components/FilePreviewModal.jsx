import React, { useEffect, useState } from 'react';
import { X, ExternalLink, Download, FileText, Music, Video, FileArchive, FileSpreadsheet, Eye, AlertCircle, RefreshCw } from 'lucide-react';
import { conversionService } from '../services/api';

export default function FilePreviewModal({ isOpen, onClose, fileData }) {
  const [blobUrl, setBlobUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const id = fileData?.id;
  const filename = fileData?.filename || 'converted_file';
  const targetFormat = fileData?.targetFormat || '';
  const originalFilename = fileData?.originalFilename;
  const fmt = (targetFormat || '').toLowerCase().replace('.', '');

  const isPdf = fmt === 'pdf';
  const isImage = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'bmp', 'tiff', 'ico'].includes(fmt);
  const isAudio = ['mp3', 'wav', 'ogg', 'aac', 'flac', 'm4a'].includes(fmt);
  const isVideo = ['mp4', 'webm', 'mov', 'avi', 'mkv'].includes(fmt);
  const isText = ['txt', 'csv', 'json', 'xml', 'html', 'md', 'log'].includes(fmt);

  const viewUrl = id ? conversionService.getViewUrl(id) : '';
  const downloadUrl = id ? conversionService.getDownloadUrl(id) : '';

  useEffect(() => {
    let active = true;
    let createdUrl = null;

    async function loadContent() {
      if (!isOpen || !id) return;
      setLoading(true);
      setLoadError(null);

      try {
        const res = await fetch(viewUrl);
        if (!res.ok) {
          throw new Error(`Failed to load file preview (Status ${res.status}).`);
        }

        const blob = await res.blob();
        if (active) {
          createdUrl = URL.createObjectURL(blob);
          setBlobUrl(createdUrl);
          setLoading(false);
        }
      } catch (err) {
        if (active) {
          console.error('[Preview Load Error]:', err);
          setLoadError(err.message || 'Unable to load file preview.');
          setLoading(false);
        }
      }
    }

    loadContent();

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [isOpen, id, viewUrl]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !fileData) return null;

  return (
    <div
      className="modal-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        backgroundColor: 'rgba(15, 23, 42, 0.75)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.25rem'
      }}
      onClick={onClose}
    >
      <div
        className="modal-card"
        style={{
          width: '100%',
          maxWidth: isPdf || isVideo ? '960px' : isImage ? '800px' : '720px',
          maxHeight: '90vh',
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '1rem 1.5rem',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            backgroundColor: '#ffffff'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                backgroundColor: 'rgba(79, 70, 229, 0.1)',
                color: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <Eye size={20} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontWeight: '700',
                  fontSize: '1.05rem',
                  color: 'var(--text-main)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}
                title={filename}
              >
                {filename}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <span className="badge badge-success" style={{ padding: '0.15rem 0.5rem', fontSize: '0.75rem' }}>
                  .{fmt.toUpperCase()}
                </span>
                {originalFilename && <span>Converted from {originalFilename}</span>}
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
            <a
              href={blobUrl || viewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary btn-sm"
              title="Open full preview in a new browser tab"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.825rem' }}
            >
              <ExternalLink size={15} />
              <span>New Tab</span>
            </a>

            <a
              href={downloadUrl}
              download={filename}
              className="btn btn-primary btn-sm"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.825rem' }}
            >
              <Download size={15} />
              <span>Download</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              className="btn btn-secondary btn-sm"
              style={{
                padding: '0.4rem',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              aria-label="Close Preview"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Modal Content Preview Body */}
        <div
          style={{
            flex: 1,
            overflow: 'auto',
            padding: isPdf ? '0.5rem' : '1.5rem',
            backgroundColor: isPdf ? '#525659' : '#f8fafc',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '400px',
            position: 'relative'
          }}
        >
          {loading && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', color: isPdf ? '#ffffff' : 'var(--text-muted)' }}>
              <div className="spinner" style={{ borderColor: isPdf ? 'rgba(255,255,255,0.2)' : 'rgba(79, 70, 229, 0.2)', borderTopColor: isPdf ? '#ffffff' : 'var(--primary)' }} />
              <span style={{ fontSize: '0.9rem', fontWeight: '500' }}>Preparing file preview...</span>
            </div>
          )}

          {!loading && loadError && (
            <div style={{ padding: '2rem', textAlign: 'center', maxWidth: '420px', backgroundColor: '#ffffff', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}>
              <AlertCircle size={36} color="var(--danger)" style={{ margin: '0 auto 0.75rem' }} />
              <h4 style={{ fontWeight: '700', marginBottom: '0.35rem', color: 'var(--text-main)' }}>Unable to render preview</h4>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>{loadError}</p>
              <a href={downloadUrl} download={filename} className="btn btn-primary btn-md">
                <Download size={16} /> Download File Directly
              </a>
            </div>
          )}

          {!loading && !loadError && (
            <>
              {/* PDF Viewer using Blob URL */}
              {isPdf && blobUrl && (
                <iframe
                  src={`${blobUrl}#toolbar=1&navpanes=0`}
                  title={filename}
                  style={{
                    width: '100%',
                    height: '68vh',
                    border: 'none',
                    borderRadius: '8px',
                    backgroundColor: '#ffffff'
                  }}
                />
              )}

              {/* Image Viewer */}
              {isImage && blobUrl && (
                <div style={{ textAlign: 'center', width: '100%', display: 'flex', justifyContent: 'center' }}>
                  <img
                    src={blobUrl}
                    alt={filename}
                    style={{
                      maxWidth: '100%',
                      maxHeight: '68vh',
                      objectFit: 'contain',
                      borderRadius: '8px',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
                      backgroundColor: '#ffffff'
                    }}
                  />
                </div>
              )}

              {/* Audio Player */}
              {isAudio && blobUrl && (
                <div
                  style={{
                    padding: '2.5rem',
                    backgroundColor: '#ffffff',
                    borderRadius: '16px',
                    textAlign: 'center',
                    width: '100%',
                    maxWidth: '480px',
                    boxShadow: '0 8px 20px rgba(0,0,0,0.06)'
                  }}
                >
                  <div
                    style={{
                      width: '64px',
                      height: '64px',
                      borderRadius: '50%',
                      backgroundColor: 'rgba(79, 70, 229, 0.1)',
                      color: 'var(--primary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 1.25rem'
                    }}
                  >
                    <Music size={32} />
                  </div>
                  <h4 style={{ fontWeight: '700', marginBottom: '0.25rem' }}>{filename}</h4>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
                    Audio File Preview
                  </p>
                  <audio controls src={blobUrl} style={{ width: '100%' }} autoPlay>
                    Your browser does not support the audio element.
                  </audio>
                </div>
              )}

              {/* Video Player */}
              {isVideo && blobUrl && (
                <div style={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
                  <video
                    controls
                    src={blobUrl}
                    style={{
                      maxWidth: '100%',
                      maxHeight: '68vh',
                      borderRadius: '12px',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
                      backgroundColor: '#000'
                    }}
                  >
                    Your browser does not support the video element.
                  </video>
                </div>
              )}

              {/* Text / CSV Viewer */}
              {isText && blobUrl && (
                <iframe
                  src={blobUrl}
                  title={filename}
                  style={{
                    width: '100%',
                    height: '62vh',
                    border: '1px solid var(--border)',
                    borderRadius: '8px',
                    backgroundColor: '#ffffff',
                    padding: '0.5rem'
                  }}
                />
              )}

              {/* Other Binary Formats (DOCX, XLSX, ZIP) */}
              {!isPdf && !isImage && !isAudio && !isVideo && !isText && (
                <div
                  style={{
                    padding: '3rem 2rem',
                    backgroundColor: '#ffffff',
                    borderRadius: '16px',
                    textAlign: 'center',
                    maxWidth: '460px',
                    width: '100%',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.06)'
                  }}
                >
                  <div
                    style={{
                      width: '64px',
                      height: '64px',
                      borderRadius: '50%',
                      backgroundColor: 'rgba(16, 185, 129, 0.1)',
                      color: 'var(--success)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 1.25rem'
                    }}
                  >
                    {fmt === 'docx' ? (
                      <FileText size={32} />
                    ) : fmt === 'xlsx' ? (
                      <FileSpreadsheet size={32} />
                    ) : (
                      <FileArchive size={32} />
                    )}
                  </div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '0.4rem', color: 'var(--text-main)' }}>
                    {filename}
                  </h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: '1.5', marginBottom: '1.75rem' }}>
                    This is a binary format (<strong>.{fmt.toUpperCase()}</strong>). You can download and open it in its native application.
                  </p>
                  <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
                    <a
                      href={blobUrl || downloadUrl}
                      download={filename}
                      className="btn btn-primary btn-md"
                    >
                      <Download size={16} /> Download File
                    </a>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
