import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import RecentConversionsDrawer from './components/RecentConversionsDrawer';

// Pages
import Home from './pages/Home';
import Converters from './pages/Converters';
import History from './pages/History';
import Privacy from './pages/Privacy';
import NotFound from './pages/NotFound';

// Styles
import './styles/global.css';
import './styles/components.css';
import './styles/responsive.css';

export default function App() {
  const [recentDrawerOpen, setRecentDrawerOpen] = useState(false);

  return (
    <ThemeProvider>
      <Router>
        <div className="app-container">
          <Navbar onOpenRecent={() => setRecentDrawerOpen(true)} />
          <main className="main-content">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/converters" element={<Converters />} />
              <Route path="/history" element={<History />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
          <Footer onOpenRecent={() => setRecentDrawerOpen(true)} />
          <RecentConversionsDrawer
            isOpen={recentDrawerOpen}
            onClose={() => setRecentDrawerOpen(false)}
          />
        </div>
      </Router>
    </ThemeProvider>
  );
}
