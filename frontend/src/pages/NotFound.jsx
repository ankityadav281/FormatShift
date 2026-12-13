import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, FileQuestion } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="not-found-page section-padded">
      <div className="container" style={{ maxWidth: '540px', textAlign: 'center' }}>
        <div className="empty-history-card">
          <FileQuestion size={56} color="var(--primary)" />
          <h1 style={{ fontSize: '2rem', fontWeight: '800', margin: '1rem 0 0.5rem' }}>Page Not Found</h1>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
            The page you are looking for does not exist or has been moved. FormatShift does not require any login or account pages.
          </p>
          <Link to="/" className="btn btn-primary btn-md">
            <ArrowLeft size={16} /> Return to Converter
          </Link>
        </div>
      </div>
    </div>
  );
}

