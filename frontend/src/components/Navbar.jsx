import React, { useState, useEffect } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeftRight, Clock, Menu, Moon, Sun, X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function Navbar({ onOpenRecent }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.hash]);

  const handleScrollToSection = (sectionId) => {
    setMobileMenuOpen(false);
    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    } else {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleOpenRecent = () => {
    setMobileMenuOpen(false);
    if (onOpenRecent) {
      onOpenRecent();
    } else {
      navigate('/history');
    }
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        {/* Brand */}
        <Link to="/" className="brand-logo" onClick={() => setMobileMenuOpen(false)}>
          <span className="brand-mark" aria-hidden="true">
            <ArrowLeftRight size={15} />
          </span>
          <span>
            Format<span className="brand-name-accent">Shift</span>
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="nav-links" aria-label="Primary navigation">
          <NavLink
            to="/"
            end
            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
          >
            Convert
          </NavLink>

          <button
            type="button"
            className={`nav-link ${location.pathname === '/converters' ? 'active' : ''}`}
            onClick={() => handleScrollToSection('converters')}
          >
            Formats
          </button>

          <button
            type="button"
            className="nav-link"
            onClick={() => handleScrollToSection('how-it-works')}
          >
            How It Works
          </button>

          <button
            type="button"
            className="nav-link"
            onClick={() => handleScrollToSection('faq')}
          >
            FAQ
          </button>

          <button
            type="button"
            className={`nav-link ${location.pathname === '/history' ? 'active' : ''}`}
            onClick={handleOpenRecent}
          >
            <Clock size={13} />
            <span>Recent</span>
          </button>
        </nav>

        {/* Right Controls */}
        <div className="nav-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          <button
            type="button"
            className="icon-btn mobile-menu-toggle"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Sheet */}
      {mobileMenuOpen && (
        <nav className="mobile-nav-sheet" aria-label="Mobile navigation">
          <NavLink
            to="/"
            end
            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            onClick={() => setMobileMenuOpen(false)}
          >
            Convert
          </NavLink>
          <button
            type="button"
            className="nav-link"
            onClick={() => handleScrollToSection('converters')}
          >
            Formats
          </button>
          <button
            type="button"
            className="nav-link"
            onClick={() => handleScrollToSection('how-it-works')}
          >
            How It Works
          </button>
          <button
            type="button"
            className="nav-link"
            onClick={() => handleScrollToSection('faq')}
          >
            FAQ
          </button>
          <button
            type="button"
            className="nav-link"
            onClick={handleOpenRecent}
          >
            <Clock size={14} />
            <span>Recent Conversions</span>
          </button>
        </nav>
      )}
    </header>
  );
}
