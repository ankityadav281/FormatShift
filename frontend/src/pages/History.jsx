import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Download, Trash2, Clock, AlertCircle, FileCheck, RefreshCw, Eye, ShieldCheck, ArrowRight } from 'lucide-react';
import { sessionHistoryService, conversionService } from '../services/api';
import FilePreviewModal from '../components/FilePreviewModal';

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function formatDate(isoString) {
  if (!isoString) return '-';
  const d = new Date(isoString);
  return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function History() {
  const [historyItems, setHistoryItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedbackMessage, setFeedbackMessage] = useState(null);
  const [previewTarget, setPreviewTarget] = useState(null);

  const loadHistory = async () => {
    setLoading(true);
    try {
      // 1. Load browser-local session storage metadata
      const local = sessionHistoryService.getLocalHistory();

      // 2. Fetch anonymous session conversions from backend API
      const serverData = await sessionHistoryService.getRecentFromServer();

      // Merge and deduplicate by public ID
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
      // Remove from state
      setHistoryItems((prev) => prev.filter((item) => (item.publicConversionId || item.id) !== id));
      // Remove from session storage
      const current = sessionHistoryService.getLocalHistory();
      const updated = current.filter((item) => (item.publicConversionId || item.id) !== id);
      sessionStorage.setItem('formatshift_history', JSON.stringify(updated));

      setFeedbackMessage('Conversion record and temporary files deleted.');
      setTimeout(() => setFeedbackMessage(null), 3000);
    } catch (err) {
      console.warn('Delete notice:', err.message);
      // Remove from UI regardless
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
    <div className="history-page section-padded">
      <div className="container">
        <div className="section-header" style={{ marginBottom: '2rem' }}>
          <span className="section-eyebrow">BROWSER SESSION STORAGE</span>
          <h1 className="section-title">Recent Conversions</h1>
          <p className="section-subtitle">
            Conversions performed during your current browser session. Files remain available for 60 minutes.
          </p>
        </div>

        {/* Privacy limitation notice card */}
        <div className="session-notice-card">
          <ShieldCheck size={20} color="var(--primary)" />
          <div>
            <strong>Anonymous & Session-Scoped:</strong> This history is kept in your current browser session without any user account.
            Files automatically expire and are purged from server disks 60 minutes after creation.
          </div>
          {historyItems.length > 0 && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={handleClearHistory}
              style={{ marginLeft: 'auto', whiteSpace: 'nowrap' }}
            >
              <Trash2 size={14} /> Clear History
            </button>
          )}
        </div>

        {feedbackMessage && (
          <div className="alert alert-success" role="alert" style={{ marginBottom: '1.5rem' }}>
            <FileCheck size={18} />
            <span>{feedbackMessage}</span>
          </div>
        )}

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem 0' }}>
            <div className="spinner" />
          </div>
        ) : historyItems.length === 0 ? (
          <div className="empty-history-card">
            <Clock size={48} color="var(--text-light)" />
            <h3>No recent conversions found</h3>
            <p>
              Files converted in your current browser session will appear here for up to 60 minutes.
            </p>
            <Link to="/" className="btn btn-primary btn-md">
              Start a New Conversion <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <div className="history-table-container">
            <table className="history-table">
              <thead>
                <tr>
                  <th>Original File</th>
                  <th>Route</th>
                  <th>Status</th>
                  <th>Output Size</th>
                  <th>Created At</th>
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
                        <div style={{ fontWeight: '600', color: 'var(--text-main)' }}>
                          {item.convertedFilename || item.originalFilename}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          Source: {item.originalFilename} ({formatBytes(item.inputSize)})
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <span className="badge badge-primary">.{item.sourceFormat?.toUpperCase()}</span>
                          <span>➔</span>
                          <span className="badge badge-success">.{item.targetFormat?.toUpperCase()}</span>
                        </div>
                      </td>
                      <td>{renderStatusBadge(item.status)}</td>
                      <td>{item.outputSize ? formatBytes(item.outputSize) : '-'}</td>
                      <td style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                        {formatDate(item.createdAt)}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.5rem', alignItems: 'center' }}>
                          {isCompleted && !isExpired && (
                            <>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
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
                              >
                                <Eye size={15} />
                              </button>

                              <a
                                href={conversionService.getDownloadUrl(publicId)}
                                download={item.convertedFilename}
                                className="btn btn-primary btn-sm"
                                title="Download converted file"
                              >
                                <Download size={15} /> Download
                              </a>
                            </>
                          )}

                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => handleDeleteItem(publicId)}
                            title="Delete this conversion record"
                            style={{ color: 'var(--danger)', borderColor: '#fecaca' }}
                          >
                            <Trash2 size={15} />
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
