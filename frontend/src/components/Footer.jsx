import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight } from 'lucide-react';

export default function Footer({ onOpenRecent }) {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-top">
          <div className="footer-brand">
            <Link to="/" className="brand-logo">
              <span className="brand-mark" aria-hidden="true">
                <ArrowLeftRight size={15} />
              </span>
              <span>
                Format<span className="brand-name-accent">Shift</span>
              </span>
            </Link>
            <p className="footer-tagline">
              Anonymous, privacy-first universal file conversion utility. No accounts, no tracking, 60-minute automatic deletion.
            </p>
          </div>

          <nav className="footer-nav" aria-label="Footer navigation">
            <Link to="/">Convert</Link>
            <Link to="/converters">Supported Formats</Link>
            {onOpenRecent ? (
              <button type="button" onClick={onOpenRecent}>
                Recent Conversions
              </button>
            ) : (
              <Link to="/history">Recent Conversions</Link>
            )}
            <Link to="/privacy">Privacy Policy</Link>
          </nav>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} FormatShift</span>
          <div className="footer-meta-pills">
            <span>ZERO_ACCOUNT</span>
            <span>·</span>
            <span>60M_RETENTION</span>
            <span>·</span>
            <span>UUID_ISOLATED</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
