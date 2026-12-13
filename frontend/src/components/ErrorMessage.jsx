import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default function ErrorMessage({
  title = 'Conversion Error',
  message,
  onRetry = null
}) {
  if (!message) return null;

  return (
    <div
      className="alert alert-danger"
      role="alert"
      style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '8px' }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
        <AlertTriangle size={16} />
        <span>{title}</span>
      </div>
      <p style={{ margin: 0, fontSize: '13px', opacity: 0.92 }}>{message}</p>
      {onRetry && (
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onRetry}
          style={{ marginTop: '4px' }}
        >
          <RotateCcw size={13} />
          <span>Try Again</span>
        </button>
      )}
    </div>
  );
}
