import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, FileQuestion } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="page-shell">
      <div className="container" style={{ maxWidth: '520px' }}>
        <div className="empty-history-card">
          <FileQuestion size={36} style={{ color: 'var(--accent-hover)' }} />
          <h1 style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)' }}>
            Page Not Found
          </h1>
          <p>
            The page you requested does not exist or has moved. FormatShift does not use login or account routes.
          </p>
          <Link to="/" className="btn btn-primary btn-sm">
            <ArrowLeft size={14} />
            <span>Return to Converter</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
