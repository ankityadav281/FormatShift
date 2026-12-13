import React from 'react';
import { ArrowRight, Sparkles, Loader2 } from 'lucide-react';

export default function FormatSelector({
  availableFormats = [],
  selectedFormat,
  onSelectFormat,
  onConvertNow,
  isConverting = false
}) {
  return (
    <div className="format-selector-section">
      <div className="format-selector-header">
        <label className="format-label">
          Select Output Format:
        </label>
        <span className="format-count-badge">
          {availableFormats.length} verified target {availableFormats.length === 1 ? 'format' : 'formats'}
        </span>
      </div>

      <div className="format-options-grid" role="radiogroup" aria-label="Available output formats">
        {availableFormats.map((format) => {
          const isSelected = selectedFormat === format;
          return (
            <button
              key={format}
              type="button"
              role="radio"
              aria-checked={isSelected}
              className={`format-option-btn ${isSelected ? 'selected' : ''}`}
              onClick={() => onSelectFormat(format)}
            >
              <span className="dot" />
              <span>.{format.toUpperCase()}</span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        className="btn btn-primary btn-lg w-100 convert-submit-btn"
        disabled={!selectedFormat || isConverting}
        onClick={onConvertNow}
      >
        {isConverting ? (
          <>
            <Loader2 size={20} className="spinning" />
            Converting file...
          </>
        ) : (
          <>
            <Sparkles size={20} />
            {selectedFormat ? `Convert to .${selectedFormat.toUpperCase()}` : 'Select an Output Format'}
            <ArrowRight size={18} />
          </>
        )}
      </button>
    </div>
  );
}
