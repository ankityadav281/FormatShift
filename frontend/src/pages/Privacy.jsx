import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Lock, Clock, FileCheck, Trash2, ArrowLeft } from 'lucide-react';

export default function Privacy() {
  return (
    <div className="privacy-page section-padded">
      <div className="container" style={{ maxWidth: '860px' }}>
        <Link to="/" className="back-link">
          <ArrowLeft size={16} /> Back to Converter
        </Link>

        <div className="privacy-card">
          <div className="privacy-card-header">
            <ShieldCheck size={36} color="var(--primary)" />
            <div>
              <h1 style={{ fontSize: '1.8rem', fontWeight: '800', marginBottom: '0.25rem' }}>
                Privacy & Data Retention Policy
              </h1>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Effective Date: November 2026 • 100% Anonymous Universal Converter
              </span>
            </div>
          </div>

          <div className="privacy-content">
            <section>
              <h3>1. Absolute Anonymous Access</h3>
              <p>
                FormatShift is strictly designed to function without login, user registration, passwords,
                or personal identification. Every visitor can immediately convert supported files without
                submitting an email address, name, or phone number.
              </p>
            </section>

            <section>
              <h3>2. 60-Minute Automatic File Retention Policy</h3>
              <p>
                We do not maintain permanent file storage. Uploaded source files and generated conversion outputs
                are stored in private, isolated temporary server directories. A background cleanup service automatically
                purges and deletes all files after <strong>60 minutes</strong>.
              </p>
            </section>

            <section>
              <h3>3. Private Storage & Unguessable Identifiers</h3>
              <p>
                Temporary files are never placed in public web-accessible static directories. Access to conversion results
                is strictly protected through unguessable, 128-bit cryptographic UUIDs. Sequential IDs are never used.
              </p>
            </section>

            <section>
              <h3>4. No Data Harvesting or Document Inspection</h3>
              <p>
                FormatShift does not read, index, analyze, or sell the contents of uploaded documents or media files.
                All processing happens in sandboxed worker pipelines purely to execute the requested conversion.
              </p>
            </section>

            <section>
              <h3>5. Browser-Local Session History</h3>
              <p>
                Recent conversion metadata displayed in your "Recent Conversions" view is kept strictly in your local
                browser session (sessionStorage). It is automatically cleared when you close your browser tab or click
                "Clear History".
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

