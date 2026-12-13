import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, ShieldCheck, Lock, Zap } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          {/* Brand Col */}
          <div className="footer-brand">
            <Link to="/" className="brand-logo">
              <div className="logo-icon-wrapper">
                <ArrowLeftRight size={20} />
              </div>
              <span className="logo-text">
                <span className="logo-text-dark">Format</span>
                <span className="logo-text-accent">Shift</span>
              </span>
            </Link>
            <p>
              Universal high-performance file conversion platform. Convert documents, images,
              spreadsheets, audio, and video securely without requiring an account.
            </p>
            <div className="footer-badge">
              <ShieldCheck size={16} /> 100% Anonymous & Private
            </div>
          </div>

          {/* Quick Tools */}
          <div>
            <h4 className="footer-heading">Conversion Tools</h4>
            <ul className="footer-links">
              <li><Link to="/converters">Document Converter</Link></li>
              <li><Link to="/converters">Image Converter</Link></li>
              <li><Link to="/converters">Spreadsheet Converter</Link></li>
              <li><Link to="/converters">Audio & Video Tools</Link></li>
              <li><Link to="/converters">Archive & Compression</Link></li>
            </ul>
          </div>

          {/* Navigation */}
          <div>
            <h4 className="footer-heading">Navigation</h4>
            <ul className="footer-links">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/converters">All Converters</Link></li>
              <li><a href="/#how-it-works">How It Works</a></li>
              <li><a href="/#features">Features</a></li>
              <li><a href="/#faq">FAQ</a></li>
              <li><Link to="/history">Recent Conversions</Link></li>
            </ul>
          </div>

          {/* Trust & Privacy */}
          <div>
            <h4 className="footer-heading">Privacy & Security</h4>
            <ul className="footer-links">
              <li><Link to="/privacy">Privacy Policy</Link></li>
              <li><span className="footer-security-item"><Lock size={14} /> No Account Required</span></li>
              <li><span className="footer-security-item"><Lock size={14} /> Auto-Deletion in 60 Mins</span></li>
              <li><span className="footer-security-item"><Lock size={14} /> Private Isolated Storage</span></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} FormatShift. All rights reserved.</p>
          <div className="footer-bottom-links">
            <Link to="/privacy">Privacy Notice</Link>
            <span>•</span>
            <span>Zero Tracking</span>
            <span>•</span>
            <span>No Cookies Required</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
