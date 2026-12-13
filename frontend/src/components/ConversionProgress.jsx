import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';

export default function ConversionProgress({
  statusMessage = 'Converting your file...',
  uploadProgress = null,
  isUploading = false,
  errorMessage = null,
  onRetry = null
}) {
  return (
    <div className="progress-card">
      {errorMessage ? (
        <>
          <span className="badge badge-danger">
            <AlertCircle size={13} />
            <span>Conversion Failed</span>
          </span>
          <div className="alert alert-danger" role="alert" style={{ maxWidth: '480px', width: '100%' }}>
            <span>{errorMessage}</span>
          </div>
          {onRetry && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
              <RotateCcw size={14} />
              <span>Try Again</span>
            </button>
          )}
        </>
      ) : (
        <>
          <div className="spinner" aria-hidden="true" />
          <div>
            <h3 className="progress-title">
              {isUploading ? 'Uploading & Validating' : 'Processing Conversion'}
            </h3>
            <p className="progress-subtitle">{statusMessage}</p>
          </div>

          {isUploading && typeof uploadProgress === 'number' ? (
            <>
              <div className="progress-track" role="progressbar" aria-valuenow={uploadProgress} aria-valuemin={0} aria-valuemax={100}>
                <div className="progress-fill" style={{ width: `${uploadProgress}%` }} />
              </div>
              <span className="mono" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                {uploadProgress}% uploaded
              </span>
            </>
          ) : (
            <>
              <div className="indeterminate-bar" />
              <span className="mono" style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                Executing in isolated per-job workspace...
              </span>
            </>
          )}
        </>
      )}
    </div>
  );
}
