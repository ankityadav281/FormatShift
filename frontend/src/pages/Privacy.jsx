import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

export default function Privacy() {
  return (
    <div className="page-shell">
      <div className="container" style={{ maxWidth: '820px' }}>
        <Link to="/" className="back-link">
          <ArrowLeft size={14} />
          <span>Back to Converter</span>
        </Link>

        <div className="privacy-card">
          <div className="privacy-card-header">
            <div className="modal-icon-box" style={{ width: '40px', height: '40px' }} aria-hidden="true">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h1 style={{ fontSize: '22px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '2px' }}>
                Privacy & Data Retention Policy
              </h1>
              <span className="mono" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                EFFECTIVE: NOVEMBER 2026 · 100% ANONYMOUS UNIVERSAL CONVERTER
              </span>
            </div>
          </div>

          <div className="privacy-content">
            <section>
              <h3>1. Anonymous Access</h3>
              <p>
                FormatShift operates without user registration, login, passwords, or personal
                identification. Every visitor can immediately convert supported files without
                submitting an email address, name, or phone number.
              </p>
            </section>

            <section>
              <h3>2. 60-Minute Automatic Retention Policy</h3>
              <p>
                We do not maintain permanent file storage. Uploaded source files and generated
                conversion outputs are stored in isolated temporary server directories. A
                background cleanup sweep runs every 10 minutes and permanently purges expired
                files after <strong>60 minutes</strong>.
              </p>
            </section>

            <section>
              <h3>3. Private Storage & Unguessable Identifiers</h3>
              <p>
                Temporary files are never exposed in public static web directories. Access to
                conversion results uses unguessable 128-bit cryptographic UUIDs with strict
                server-side path-traversal checks.
              </p>
            </section>

            <section>
              <h3>4. Zero Content Harvesting</h3>
              <p>
                FormatShift does not index, analyze, or sell uploaded document or media contents.
                Each conversion executes inside a per-job scratch workspace bounded by a strict
                execution timeout solely to produce the requested target format.
              </p>
            </section>

            <section>
              <h3>5. Browser-Local Session History</h3>
              <p>
                Recent conversion metadata shown in the Recent Conversions drawer and History page
                is scoped strictly to your active browser session (<span className="mono">sessionStorage</span>).
                It is automatically cleared when the browser tab closes or when you clear history.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
