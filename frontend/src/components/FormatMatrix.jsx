import React, { useMemo, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';

const FILTER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'documents', label: 'Documents' },
  { id: 'images', label: 'Images' },
  { id: 'spreadsheets', label: 'Spreadsheets' },
  { id: 'media', label: 'Audio & Video' },
  { id: 'archives', label: 'Archives' }
];

const FORMAT_GROUP_BY_EXT = {
  pdf: 'documents',
  docx: 'documents',
  txt: 'documents',
  pptx: 'documents',
  jpg: 'images',
  jpeg: 'images',
  png: 'images',
  webp: 'images',
  avif: 'images',
  tiff: 'images',
  tif: 'images',
  gif: 'images',
  svg: 'images',
  csv: 'spreadsheets',
  xlsx: 'spreadsheets',
  wav: 'media',
  mp3: 'media',
  ogg: 'media',
  mp4: 'media',
  webm: 'media',
  zip: 'archives'
};

const FORMAT_KEYWORDS = {
  jpg: 'jpeg photo image',
  png: 'transparent lossless image',
  webp: 'web image modern',
  avif: 'next-gen image av1',
  tiff: 'tif print raster',
  gif: 'animated image',
  svg: 'vector graphic',
  pdf: 'portable document',
  docx: 'microsoft word document',
  txt: 'plain text',
  pptx: 'powerpoint presentation slides',
  csv: 'comma separated values table',
  xlsx: 'microsoft excel spreadsheet',
  wav: 'uncompressed audio',
  mp3: 'audio track music',
  ogg: 'vorbis audio',
  mp4: 'video audio extract',
  webm: 'web video audio extract',
  zip: 'archive compress extract',
  json: 'structured data manifest'
};

const TAB_LABEL = {
  documents: 'DOC',
  images: 'IMG',
  spreadsheets: 'SHEET',
  media: 'MEDIA',
  archives: 'ARCHIVE'
};

function describeRoute(from, to) {
  if (from === 'any' && to === 'zip') {
    return 'Compress any supported file into ZIP';
  }
  if (from === 'zip' && to === 'json') {
    return 'Inspect archive entries as JSON';
  }
  if ((from === 'mp4' || from === 'webm') && to === 'mp3') {
    return `Extract MP3 audio from .${from.toUpperCase()} video`;
  }
  if (to === 'pdf') {
    return `Export .${from.toUpperCase()} as portable PDF`;
  }
  if (from === 'pdf') {
    return `Extract .${to.toUpperCase()} from PDF document`;
  }
  return `Convert .${from.toUpperCase()} to .${to.toUpperCase()}`;
}

export default function FormatMatrix({
  conversionMap = {},
  categories = [],
  selectedRoute = null,
  onSelectRoute,
  loading = false
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all');

  const routes = useMemo(() => {
    const list = [];
    const seen = new Set();

    Object.entries(conversionMap).forEach(([rawSrc, targets]) => {
      // Skip redundant extension aliases in the visual matrix (search still matches them via keywords)
      if (rawSrc === 'jpeg' || rawSrc === 'tif') return;

      const group = FORMAT_GROUP_BY_EXT[rawSrc] || 'documents';
      if (!Array.isArray(targets)) return;

      targets.forEach((rawTgt) => {
        if (rawTgt === 'zip' && rawSrc !== 'any') return;
        const key = `${rawSrc}->${rawTgt}`;
        if (seen.has(key)) return;
        seen.add(key);

        list.push({
          id: key,
          from: rawSrc,
          to: rawTgt,
          group,
          tag: TAB_LABEL[group] || 'FILE',
          description: describeRoute(rawSrc, rawTgt),
          searchIndex: `${rawSrc} ${rawTgt} .${rawSrc} .${rawTgt} ${rawSrc}->${rawTgt} ${rawSrc} to ${rawTgt} ${group} ${
            FORMAT_KEYWORDS[rawSrc] || ''
          } ${FORMAT_KEYWORDS[rawTgt] || ''}`.toLowerCase()
        });
      });
    });

    // Include archive compression route advertised in backend categories
    const archiveCat = categories.find((c) => c.id === 'archive');
    if (archiveCat?.pairs) {
      archiveCat.pairs.forEach((pair) => {
        const key = `${pair.from}->${pair.to}`;
        if (!seen.has(key)) {
          seen.add(key);
          list.push({
            id: key,
            from: pair.from,
            to: pair.to,
            group: 'archives',
            tag: TAB_LABEL.archives,
            description: describeRoute(pair.from, pair.to),
            searchIndex: `${pair.from} ${pair.to} .${pair.from} .${pair.to} archive compress zip json`.toLowerCase()
          });
        }
      });
    }

    return list;
  }, [conversionMap, categories]);

  const tabCounts = useMemo(() => {
    const counts = { all: routes.length };
    FILTER_TABS.forEach((t) => {
      if (t.id !== 'all') {
        counts[t.id] = routes.filter((r) => r.group === t.id).length;
      }
    });
    return counts;
  }, [routes]);

  const filteredRoutes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return routes.filter((route) => {
      const matchesTab = activeTab === 'all' || route.group === activeTab;
      if (!matchesTab) return false;
      if (!q) return true;
      return route.searchIndex.includes(q) || route.description.toLowerCase().includes(q);
    });
  }, [routes, activeTab, searchQuery]);

  const handleReset = () => {
    setSearchQuery('');
    setActiveTab('all');
  };

  return (
    <div className="format-matrix">
      <div className="matrix-controls">
        <div className="matrix-search-row">
          <div className="search-input-wrap">
            <Search size={15} className="search-input-icon" aria-hidden="true" />
            <input
              type="text"
              className="form-input search-input-field"
              placeholder="Search a format, extension, or conversion..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search supported file formats and conversion routes"
            />
            {searchQuery && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <span className="matrix-count-meta">
            {filteredRoutes.length} {filteredRoutes.length === 1 ? 'route' : 'routes'}
          </span>
        </div>

        <div className="category-tabs" role="tablist" aria-label="Filter converters by category">
          {FILTER_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`category-tab ${isActive ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                <span>{tab.label}</span>
                <span className="category-tab-count">{tabCounts[tab.id] || 0}</span>
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="matrix-empty">
          <div className="spinner" />
          <p>Loading verified conversion routes...</p>
        </div>
      ) : filteredRoutes.length > 0 ? (
        <div className="format-matrix-grid">
          {filteredRoutes.map((route) => {
            const isSelected =
              selectedRoute?.from === route.from && selectedRoute?.to === route.to;
            return (
              <button
                key={route.id}
                type="button"
                className={`route-tile ${isSelected ? 'selected' : ''}`}
                onClick={() => onSelectRoute({ from: route.from, to: route.to })}
              >
                <div className="route-tile-top">
                  <span className="route-pair">
                    <span>{route.from === 'any' ? 'ANY' : `.${route.from.toUpperCase()}`}</span>
                    <ArrowRight size={13} className="route-arrow" />
                    <span>.{route.to.toUpperCase()}</span>
                  </span>
                  <span className="route-ext-tag">{route.tag}</span>
                </div>
                <span className="route-desc">{route.description}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="matrix-empty">
          <p>
            No supported conversion routes match{' '}
            {searchQuery ? <span className="mono">"{searchQuery}"</span> : 'this filter'}.
          </p>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleReset}>
            Reset filters
          </button>
        </div>
      )}
    </div>
  );
}
