import React from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';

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
        <span className="format-label">Output Format</span>
        <span className="badge mono">
          {availableFormats.length} {availableFormats.length === 1 ? 'target' : 'targets'}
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
              <span className="format-option-dot" aria-hidden="true" />
              <span>.{format.toUpperCase()}</span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        className="btn btn-primary btn-lg w-100"
        disabled={!selectedFormat || isConverting}
        onClick={onConvertNow}
      >
        {isConverting ? (
          <>
            <Loader2 size={16} className="spinning" />
            <span>Converting file...</span>
          </>
        ) : (
          <>
            <span>
              {selectedFormat ? `Convert to .${selectedFormat.toUpperCase()}` : 'Select an Output Format'}
            </span>
            <ArrowRight size={16} />
          </>
        )}
      </button>
    </div>
  );
}
