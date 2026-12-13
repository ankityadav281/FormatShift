import React from 'react';
import { Image, FileText, Table, Music, Video, Archive, Presentation, ArrowRight } from 'lucide-react';

const ICON_MAP = {
  Image,
  FileText,
  Table,
  Music,
  Video,
  Archive,
  Presentation
};

export default function ConverterCard({ category, onSelectCategory }) {
  const IconComponent = ICON_MAP[category.icon] || FileText;

  // Extract unique inputs and outputs for clear display
  const inputs = Array.from(new Set(category.pairs.map((p) => p.from.toUpperCase()))).join(', ');
  const outputs = Array.from(new Set(category.pairs.map((p) => p.to.toUpperCase()))).join(', ');

  return (
    <div className="card converter-card">
      <div className="converter-card-content">
        <div className="converter-card-top">
          <div className="converter-icon-box">
            <IconComponent size={24} />
          </div>
          <div>
            <h3 className="converter-card-title">{category.name}</h3>
            <span className="converter-card-count">{category.pairs.length} conversion routes</span>
          </div>
        </div>

        <p className="converter-card-desc">{category.description}</p>

        <div className="converter-specs">
          <div className="spec-row">
            <span className="spec-label">Accepted Input:</span>
            <span className="spec-value">{inputs}</span>
          </div>
          <div className="spec-row">
            <span className="spec-label">Target Output:</span>
            <span className="spec-value spec-output">{outputs}</span>
          </div>
        </div>

        <div className="format-tags">
          {category.pairs.slice(0, 3).map((p, idx) => (
            <span key={idx} className="badge badge-primary">
              .{p.from.toUpperCase()} ➔ .{p.to.toUpperCase()}
            </span>
          ))}
          {category.pairs.length > 3 && (
            <span className="badge badge-muted">+{category.pairs.length - 3} more</span>
          )}
        </div>
      </div>

      <button
        type="button"
        className="btn btn-outline converter-btn"
        onClick={() => onSelectCategory(category)}
      >
        <span>Convert Now</span>
        <ArrowRight size={16} />
      </button>
    </div>
  );
}
