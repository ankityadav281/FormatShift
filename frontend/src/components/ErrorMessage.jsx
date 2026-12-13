import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default function ErrorMessage({
  title = 'Conversion Error',
  message,
  onRetry = null
}) {
  if (!message) return null;

  return (
    <div className="alert alert-danger" role="alert" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '0.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '700' }}>
        <AlertTriangle size={18} />
        <span>{title}</span>
      </div>
      <p style={{ margin: 0, fontSize: '0.875rem', color: '#991b1b' }}>
        {message}
      </p>
      {onRetry && (
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onRetry}
          style={{ marginTop: '0.5rem', alignSelf: 'flex-start' }}
        >
          <RotateCcw size={14} /> Try Again
        </button>
      )}
    </div>
  );
}

