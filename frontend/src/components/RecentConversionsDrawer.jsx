import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Download, ExternalLink, Eye, RefreshCw, Trash2, X } from 'lucide-react';
import { conversionService, sessionHistoryService } from '../services/api';
import FilePreviewModal from './FilePreviewModal';

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function formatShortTime(isoString) {
  if (!isoString) return '-';
  const d = new Date(isoString);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function RecentConversionsDrawer({ isOpen, onClose }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [previewTarget, setPreviewTarget] = useState(null);
  const closeBtnRef = useRef(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const local = sessionHistoryService.getLocalHistory();
      const serverData = await sessionHistoryService.getRecentFromServer();

      const map = new Map();
      [...local, ...serverData].forEach((item) => {
        const key = item.publicConversionId || item.id;
        if (key && !map.has(key)) {
          map.set(key, item);
        }
      });

      const merged = Array.from(map.values()).sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      );
      setItems(merged);
    } catch (err) {
      console.error('Failed to load recent conversions:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadHistory();
      setTimeout(() => closeBtnRef.current?.focus(), 20);
    }
  }, [isOpen, loadHistory]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !previewTarget) {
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
  }, [isOpen, onClose, previewTarget]);

  const handleClearAll = () => {
    if (window.confirm('Clear your local conversion history for this browser session?')) {
      sessionHistoryService.clearLocalHistory();
      setItems([]);
    }
  };

  const handleDeleteItem = async (id) => {
    try {
      await conversionService.deleteConversion(id);
    } catch {
      // Remove from local session view even if already expired on server
    }
    setItems((prev) => prev.filter((item) => (item.publicConversionId || item.id) !== id));
    const current = sessionHistoryService.getLocalHistory();
    const updated = current.filter((item) => (item.publicConversionId || item.id) !== id);
    sessionStorage.setItem('formatshift_history', JSON.stringify(updated));
  };

  const renderStatus = (status) => {
    switch (status) {
      case 'completed':
        return <span className="badge badge-success">Done</span>;
      case 'processing':
        return <span className="badge badge-warning">Running</span>;
      case 'failed':
        return <span className="badge badge-danger">Failed</span>;
      case 'expired':
        return <span className="badge badge-muted">Expired</span>;
      default:
        return <span className="badge">{status}</span>;
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div
        className="drawer-backdrop"
        onClick={onClose}
        role="presentation"
      >
        <aside
          className="drawer-panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="recent-drawer-title"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="drawer-header">
            <div className="drawer-title-group">
              <h2 id="recent-drawer-title" className="drawer-title">
                Recent Conversions
              </h2>
              <span className="drawer-subtitle">
                SESSION-SCOPED · AUTO-PURGED AFTER 60 MIN
              </span>
            </div>

            <div className="drawer-header-actions">
              <button
                type="button"
                className="icon-btn"
                onClick={loadHistory}
                title="Refresh history"
                aria-label="Refresh recent conversions"
              >
                <RefreshCw size={14} className={loading ? 'spinning' : ''} />
              </button>

              {items.length > 0 && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={handleClearAll}
                  title="Clear session history"
                >
                  Clear
                </button>
              )}

              <button
                ref={closeBtnRef}
                type="button"
                className="icon-btn"
                onClick={onClose}
                aria-label="Close recent conversions drawer"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          <div className="drawer-body">
            {loading ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', padding: '48px 16px' }}>
                <div className="spinner" />
                <span className="mono" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Loading session history...
                </span>
              </div>
            ) : items.length === 0 ? (
              <div className="empty-history-card">
                <Clock size={26} style={{ color: 'var(--text-muted)' }} />
                <h3>No recent conversions</h3>
                <p>
                  Files converted in this browser session appear here for up to 60 minutes.
                </p>
              </div>
            ) : (
              items.map((item) => {
                const publicId = item.publicConversionId || item.id;
                const isAvailable = item.status === 'completed';

                return (
                  <div key={publicId} className="drawer-row">
                    <div className="drawer-row-main">
                      <div className="drawer-row-name" title={item.convertedFilename || item.originalFilename}>
                        {item.convertedFilename || item.originalFilename}
                      </div>
                      <div className="drawer-row-meta">
                        <span className="badge badge-accent">
                          .{item.sourceFormat?.toUpperCase()}
                        </span>
                        <ArrowRight size={11} />
                        <span className="badge">.{item.targetFormat?.toUpperCase()}</span>
                        {renderStatus(item.status)}
                        {item.outputSize ? <span>{formatBytes(item.outputSize)}</span> : null}
                        <span>{formatShortTime(item.createdAt)}</span>
                      </div>
                    </div>

                    <div className="drawer-row-actions">
                      {isAvailable && (
                        <>
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={() =>
                              setPreviewTarget({
                                id: publicId,
                                filename: item.convertedFilename,
                                targetFormat: item.targetFormat,
                                originalFilename: item.originalFilename,
                                size: item.outputSize
                              })
                            }
                            title="Preview file"
                            aria-label={`Preview ${item.convertedFilename}`}
                          >
                            <Eye size={14} />
                          </button>
                          <a
                            href={conversionService.getDownloadUrl(publicId)}
                            download={item.convertedFilename}
                            className="icon-btn"
                            title="Download file"
                            aria-label={`Download ${item.convertedFilename}`}
                          >
                            <Download size={14} />
                          </a>
                        </>
                      )}
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => handleDeleteItem(publicId)}
                        title="Delete conversion"
                        aria-label={`Delete ${item.convertedFilename || item.originalFilename}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="drawer-footer">
            <span className="mono">{items.length} {items.length === 1 ? 'entry' : 'entries'}</span>
            <Link
              to="/history"
              onClick={onClose}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: 'var(--accent-hover)', fontWeight: 500 }}
            >
              <span>Full history view</span>
              <ExternalLink size={12} />
            </Link>
          </div>
        </aside>
      </div>

      {previewTarget && (
        <FilePreviewModal
          isOpen={!!previewTarget}
          onClose={() => setPreviewTarget(null)}
          fileData={previewTarget}
        />
      )}
    </>
  );
}
