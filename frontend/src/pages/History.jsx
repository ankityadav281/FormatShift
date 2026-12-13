import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Download, Eye, FileCheck, ShieldCheck, Trash2 } from 'lucide-react';
import { conversionService, sessionHistoryService } from '../services/api';
import FilePreviewModal from '../components/FilePreviewModal';

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

function formatDate(isoString) {
  if (!isoString) return '-';
  const d = new Date(isoString);
  return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

export default function History() {
  const [historyItems, setHistoryItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedbackMessage, setFeedbackMessage] = useState(null);
  const [previewTarget, setPreviewTarget] = useState(null);

  const loadHistory = async () => {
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

      setHistoryItems(merged);
    } catch (err) {
      console.error('Failed to load recent history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleClearHistory = () => {
    if (window.confirm('Clear your local conversion history for this browser session?')) {
      sessionHistoryService.clearLocalHistory();
      setHistoryItems([]);
      setFeedbackMessage('Local session history cleared successfully.');
      setTimeout(() => setFeedbackMessage(null), 3000);
    }
  };

  const handleDeleteItem = async (id) => {
    try {
      await conversionService.deleteConversion(id);
      setHistoryItems((prev) => prev.filter((item) => (item.publicConversionId || item.id) !== id));
      const current = sessionHistoryService.getLocalHistory();
      const updated = current.filter((item) => (item.publicConversionId || item.id) !== id);
      sessionStorage.setItem('formatshift_history', JSON.stringify(updated));

      setFeedbackMessage('Conversion record and temporary files deleted.');
      setTimeout(() => setFeedbackMessage(null), 3000);
    } catch (err) {
      console.warn('Delete notice:', err.message);
      setHistoryItems((prev) => prev.filter((item) => (item.publicConversionId || item.id) !== id));
    }
  };

  const renderStatusBadge = (status) => {
    switch (status) {
      case 'completed':
        return <span className="badge badge-success">Completed</span>;
      case 'processing':
        return <span className="badge badge-warning">Processing</span>;
      case 'failed':
        return <span className="badge badge-danger">Failed</span>;
      case 'expired':
        return <span className="badge badge-muted">Expired</span>;
      default:
        return <span className="badge">{status}</span>;
    }
  };

  return (
    <div className="page-shell">
      <div className="container">
        <div className="section-head">
          <span className="section-eyebrow">BROWSER SESSION STORAGE</span>
          <h1 className="section-title">Recent Conversions</h1>
          <p className="section-subtitle">
            Conversions performed during your current browser session. Temporary files expire after 60 minutes.
          </p>
        </div>

        <div className="session-notice-card">
          <div className="session-notice-text">
            <ShieldCheck size={18} style={{ color: 'var(--accent-hover)', flexShrink: 0 }} />
            <div>
              <strong style={{ color: 'var(--text-primary)' }}>Anonymous & Session-Scoped:</strong>{' '}
              Stored only for your current browser tab session. Server files are automatically purged after 60 minutes.
            </div>
          </div>

          {historyItems.length > 0 && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={handleClearHistory}
            >
              <Trash2 size={13} />
              <span>Clear History</span>
            </button>
          )}
        </div>

        {feedbackMessage && (
          <div className="alert alert-success" role="alert" style={{ marginBottom: '16px' }}>
            <FileCheck size={16} />
            <span>{feedbackMessage}</span>
          </div>
        )}

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '56px 0' }}>
            <div className="spinner" />
          </div>
        ) : historyItems.length === 0 ? (
          <div className="empty-history-card">
            <Clock size={32} style={{ color: 'var(--text-muted)' }} />
            <h3>No recent conversions found</h3>
            <p>
              Files converted in your current browser session will appear here for up to 60 minutes.
            </p>
            <Link to="/" className="btn btn-primary btn-sm">
              <span>Start a New Conversion</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        ) : (
          <div className="history-table-container">
            <table className="history-table">
              <thead>
                <tr>
                  <th>File</th>
                  <th>Route</th>
                  <th>Status</th>
                  <th>Output Size</th>
                  <th>Created</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {historyItems.map((item) => {
                  const publicId = item.publicConversionId || item.id;
                  const isCompleted = item.status === 'completed';
                  const isExpired = item.status === 'expired';

                  return (
                    <tr key={publicId}>
                      <td>
                        <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>
                          {item.convertedFilename || item.originalFilename}
                        </div>
                        <div className="mono" style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                          {item.originalFilename} ({formatBytes(item.inputSize)})
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <span className="badge badge-accent">.{item.sourceFormat?.toUpperCase()}</span>
                          <ArrowRight size={12} style={{ color: 'var(--text-muted)' }} />
                          <span className="badge badge-success">.{item.targetFormat?.toUpperCase()}</span>
                        </div>
                      </td>
                      <td>{renderStatusBadge(item.status)}</td>
                      <td className="mono" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                        {item.outputSize ? formatBytes(item.outputSize) : '-'}
                      </td>
                      <td className="mono" style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                        {formatDate(item.createdAt)}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                          {isCompleted && !isExpired && (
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
                                title="Preview converted file"
                                aria-label={`Preview ${item.convertedFilename}`}
                              >
                                <Eye size={14} />
                              </button>

                              <a
                                href={conversionService.getDownloadUrl(publicId)}
                                download={item.convertedFilename}
                                className="btn btn-primary btn-sm"
                                title="Download converted file"
                              >
                                <Download size={13} />
                                <span>Download</span>
                              </a>
                            </>
                          )}

                          <button
                            type="button"
                            className="icon-btn"
                            onClick={() => handleDeleteItem(publicId)}
                            title="Delete this conversion record"
                            aria-label={`Delete ${item.convertedFilename || item.originalFilename}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {previewTarget && (
        <FilePreviewModal
          isOpen={!!previewTarget}
          onClose={() => setPreviewTarget(null)}
          fileData={previewTarget}
        />
      )}
    </div>
  );
}
