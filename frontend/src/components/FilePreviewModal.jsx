import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Download,
  ExternalLink,
  Eye,
  FileArchive,
  FileSpreadsheet,
  FileText,
  Music,
  X
} from 'lucide-react';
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
  const isImage = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'bmp', 'tiff', 'avif', 'ico'].includes(fmt);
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
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !fileData) return null;

  const maxWidth = isPdf || isVideo ? '940px' : isImage ? '780px' : '700px';

  return (
    <div className="modal-overlay" onClick={onClose} role="presentation">
      <div
        className="modal-card"
        style={{ maxWidth }}
        role="dialog"
        aria-modal="true"
        aria-label={`Preview ${filename}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div className="modal-header-left">
            <div className="modal-icon-box" aria-hidden="true">
              <Eye size={16} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="modal-title" title={filename}>
                {filename}
              </div>
              <div className="modal-meta">
                <span className="badge badge-success">.{fmt.toUpperCase()}</span>
                {originalFilename && <span>from {originalFilename}</span>}
              </div>
            </div>
          </div>

          <div className="modal-header-actions">
            <a
              href={blobUrl || viewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary btn-sm"
              title="Open preview in new tab"
            >
              <ExternalLink size={13} />
              <span>New Tab</span>
            </a>

            <a
              href={downloadUrl}
              download={filename}
              className="btn btn-primary btn-sm"
            >
              <Download size={13} />
              <span>Download</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              className="icon-btn"
              aria-label="Close Preview"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        <div className={`modal-body ${isPdf ? 'modal-body--pdf' : ''}`}>
          {loading && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', color: 'var(--text-secondary)' }}>
              <div className="spinner" />
              <span className="mono" style={{ fontSize: '12px' }}>
                Preparing file preview...
              </span>
            </div>
          )}

          {!loading && loadError && (
            <div className="modal-fallback-card">
              <AlertCircle size={28} style={{ color: 'var(--error)' }} />
              <h4>Unable to render preview</h4>
              <p>{loadError}</p>
              <a href={downloadUrl} download={filename} className="btn btn-primary btn-sm">
                <Download size={14} />
                <span>Download File Directly</span>
              </a>
            </div>
          )}

          {!loading && !loadError && (
            <>
              {isPdf && blobUrl && (
                <iframe
                  src={`${blobUrl}#toolbar=1&navpanes=0`}
                  title={filename}
                  style={{
                    width: '100%',
                    height: '68vh',
                    border: '1px solid var(--border-primary)',
                    borderRadius: '8px',
                    backgroundColor: '#ffffff'
                  }}
                />
              )}

              {isImage && blobUrl && (
                <img
                  src={blobUrl}
                  alt={filename}
                  style={{
                    maxWidth: '100%',
                    maxHeight: '68vh',
                    objectFit: 'contain',
                    borderRadius: '8px',
                    border: '1px solid var(--border-primary)'
                  }}
                />
              )}

              {isAudio && blobUrl && (
                <div className="modal-fallback-card" style={{ maxWidth: '460px' }}>
                  <div className="modal-icon-box" style={{ width: '48px', height: '48px' }}>
                    <Music size={22} />
                  </div>
                  <h4>{filename}</h4>
                  <p>Audio preview</p>
                  <audio controls src={blobUrl} style={{ width: '100%' }}>
                    Your browser does not support the audio element.
                  </audio>
                </div>
              )}

              {isVideo && blobUrl && (
                <video
                  controls
                  src={blobUrl}
                  style={{
                    maxWidth: '100%',
                    maxHeight: '68vh',
                    borderRadius: '8px',
                    backgroundColor: '#000'
                  }}
                >
                  Your browser does not support the video element.
                </video>
              )}

              {isText && blobUrl && (
                <iframe
                  src={blobUrl}
                  title={filename}
                  style={{
                    width: '100%',
                    height: '62vh',
                    border: '1px solid var(--border-primary)',
                    borderRadius: '8px',
                    backgroundColor: '#ffffff'
                  }}
                />
              )}

              {!isPdf && !isImage && !isAudio && !isVideo && !isText && (
                <div className="modal-fallback-card">
                  <div className="modal-icon-box" style={{ width: '48px', height: '48px' }}>
                    {fmt === 'docx' ? (
                      <FileText size={22} />
                    ) : fmt === 'xlsx' ? (
                      <FileSpreadsheet size={22} />
                    ) : (
                      <FileArchive size={22} />
                    )}
                  </div>
                  <h3>{filename}</h3>
                  <p>
                    Binary format (<span className="mono">.{fmt.toUpperCase()}</span>). Download to open in its native application.
                  </p>
                  <a href={blobUrl || downloadUrl} download={filename} className="btn btn-primary btn-sm">
                    <Download size={14} />
                    <span>Download File</span>
                  </a>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
