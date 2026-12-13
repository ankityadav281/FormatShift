import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import FormatMatrix from '../components/FormatMatrix';
import { conversionService } from '../services/api';

export default function Converters() {
  const [conversionMap, setConversionMap] = useState({});
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    async function fetchMetadata() {
      try {
        const res = await conversionService.getSupported();
        if (res.success && res.data) {
          setConversionMap(res.data.conversionMap || {});
          setCategories(res.data.categories || []);
        }
      } catch (err) {
        console.error('Failed to load supported converters:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchMetadata();
  }, []);

  const handleSelectRoute = (route) => {
    navigate('/', { state: { preselectedRoute: route } });
  };

  return (
    <div className="page-shell">
      <div className="container">
        <Link to="/" className="back-link">
          <ArrowLeft size={14} />
          <span>Back to Converter</span>
        </Link>

        <div className="section-head">
          <span className="section-eyebrow">SUPPORTED CONVERTERS</span>
          <h1 className="section-title">Supported File Converters</h1>
          <p className="section-subtitle">
            Find the format you need and start converting instantly. Every route maps directly to a verified backend converter.
          </p>
        </div>

        <FormatMatrix
          conversionMap={conversionMap}
          categories={categories}
          onSelectRoute={handleSelectRoute}
          loading={loading}
        />
      </div>
    </div>
  );
}
