import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeftRight, Menu, X, Zap } from 'lucide-react';

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleStartConverting = () => {
    setMobileMenuOpen(false);
    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 100);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleScrollToSection = (sectionId) => {
    setMobileMenuOpen(false);
    if (location.pathname !== '/') {
      navigate(`/#${sectionId}`);
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 150);
    } else {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="navbar">
      <div className="container">
        {/* Brand Logo */}
        <Link to="/" className="brand-logo" onClick={() => setMobileMenuOpen(false)}>
          <div className="logo-icon-wrapper">
            <ArrowLeftRight size={22} />
          </div>
          <span className="logo-text">
            <span className="logo-text-dark">Format</span>
            <span className="logo-text-accent">Shift</span>
          </span>
        </Link>

        {/* Desktop Nav Links */}
        <nav className={`nav-links ${mobileMenuOpen ? 'open' : ''}`}>
          <NavLink
            to="/"
            className={({ isActive }) => (isActive && location.pathname === '/' ? 'nav-link active' : 'nav-link')}
            onClick={() => setMobileMenuOpen(false)}
            end
          >
            Home
          </NavLink>
          <NavLink
            to="/converters"
            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            onClick={() => setMobileMenuOpen(false)}
          >
            All Converters
          </NavLink>
          <button
            type="button"
            className="nav-link nav-link-btn"
            onClick={() => handleScrollToSection('how-it-works')}
          >
            How It Works
          </button>
          <button
            type="button"
            className="nav-link nav-link-btn"
            onClick={() => handleScrollToSection('features')}
          >
            Features
          </button>
          <button
            type="button"
            className="nav-link nav-link-btn"
            onClick={() => handleScrollToSection('faq')}
          >
            FAQ
          </button>
          <NavLink
            to="/history"
            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            onClick={() => setMobileMenuOpen(false)}
          >
            Recent
          </NavLink>

          {/* Mobile CTA */}
          <div className="mobile-cta-wrapper" style={{ display: mobileMenuOpen ? 'block' : 'none' }}>
            <button
              type="button"
              className="btn btn-primary btn-sm w-100"
              onClick={handleStartConverting}
            >
              <Zap size={16} /> Start Converting
            </button>
          </div>
        </nav>

        {/* Right CTA Button (Desktop) */}
        <div className="nav-actions">
          <button
            type="button"
            className="btn btn-primary btn-sm start-converting-btn"
            onClick={handleStartConverting}
          >
            <Zap size={16} /> Start Converting
          </button>

          {/* Mobile Menu Toggle Button */}
          <button
            type="button"
            className="mobile-toggle-btn"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? 'Close Navigation Menu' : 'Open Navigation Menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>
    </header>
  );
}
