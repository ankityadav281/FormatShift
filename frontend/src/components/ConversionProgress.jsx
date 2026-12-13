import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';

export default function ConversionProgress({
  statusMessage = 'Converting your file...',
  errorMessage = null,
  onRetry = null
}) {
  return (
    <div className="progress-card">
      {errorMessage ? (
        <>
          <div className="badge badge-danger" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}>
            <AlertCircle size={20} /> Conversion Failed
          </div>
          <div className="alert alert-danger" style={{ maxWidth: '500px', margin: '0 auto' }}>
            <span>{errorMessage}</span>
          </div>
          {onRetry && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
              <RotateCcw size={16} /> Try Again
            </button>
          )}
        </>
      ) : (
        <>
          <div className="spinner" />
          <div>
            <h4 style={{ fontSize: '1.2rem', fontWeight: '700', marginBottom: '0.35rem' }}>
              Processing Conversion
            </h4>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              {statusMessage}
            </p>
          </div>
          <div className="indeterminate-bar" />
          <span style={{ fontSize: '0.8rem', color: 'var(--text-light)' }}>
            Please wait while our server processes your file...
          </span>
        </>
      )}
    </div>
  );
}

