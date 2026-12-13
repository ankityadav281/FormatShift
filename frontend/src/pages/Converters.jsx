import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter } from 'lucide-react';
import ConverterCard from '../components/ConverterCard';
import { conversionService } from '../services/api';

export default function Converters() {
  const [categories, setCategories] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('all');
  const navigate = useNavigate();

  useEffect(() => {
    async function fetchMetadata() {
      try {
        const res = await conversionService.getSupported();
        if (res.success && res.data) {
          setCategories(res.data.categories || []);
        }
      } catch (err) {
        console.error('Failed to load categories:', err);
      }
    }
    fetchMetadata();
  }, []);

  const handleSelectCategory = () => {
    navigate('/');
  };

  const filteredCategories = categories.filter((cat) => {
    const matchesSearch =
      cat.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cat.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cat.formats.some((f) => f.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesCategory = selectedCategoryId === 'all' || cat.id === selectedCategoryId;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="converters-page" style={{ padding: '3.5rem 0 5rem' }}>
      <div className="container">
        <div className="section-header">
          <h1 className="section-title">All File Converters</h1>
          <p className="section-subtitle">
            Browse our comprehensive suite of verified conversion tools for images, documents,
            spreadsheets, audio, video, and archives.
          </p>
        </div>

        {/* Search & Filter Bar */}
        <div
          style={{
            maxWidth: '680px',
            margin: '0 auto 2.5rem',
            display: 'flex',
            gap: '1rem',
            alignItems: 'center'
          }}
        >
          <div style={{ position: 'relative', flex: 1 }}>
            <input
              type="text"
              className="form-input"
              placeholder="Search by format or name (e.g. PDF, PNG, Excel, MP3)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '2.5rem' }}
            />
            <Search
              size={18}
              color="var(--text-muted)"
              style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }}
            />
          </div>

          <select
            className="form-input"
            style={{ width: 'auto' }}
            value={selectedCategoryId}
            onChange={(e) => setSelectedCategoryId(e.target.value)}
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Converters Grid */}
        <div className="converters-grid">
          {filteredCategories.length > 0 ? (
            filteredCategories.map((category) => (
              <ConverterCard
                key={category.id}
                category={category}
                onSelectCategory={handleSelectCategory}
              />
            ))
          ) : (
            <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '3rem 0' }}>
              <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>
                No converters found matching "{searchQuery}".
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

