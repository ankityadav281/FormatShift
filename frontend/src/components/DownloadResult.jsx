import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, Download, Eye, FileCheck, RefreshCw } from 'lucide-react';
import { conversionService } from '../services/api';
import FilePreviewModal from './FilePreviewModal';

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

export default function DownloadResult({ result, onConvertAnother }) {
  const [previewOpen, setPreviewOpen] = useState(false);

  if (!result) return null;

  const publicId = result.publicConversionId || result.conversionId || result.id;
  const downloadUrl = conversionService.getDownloadUrl(publicId);

  return (
    <div className="download-result-card">
      <div className="success-badge-icon">
        <CheckCircle2 size={22} />
      </div>

      <div>
        <h3 style={{ fontSize: '17px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>
          Conversion Complete
        </h3>
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
          Your converted output is ready to preview or download.
        </p>
      </div>

      <div className="result-summary-box">
        <div className="result-summary-top">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <FileCheck size={20} style={{ color: 'var(--success)', flexShrink: 0 }} />
            <div style={{ minWidth: 0 }}>
              <div className="result-file-title">{result.convertedFilename}</div>
              <div className="result-file-origin">
                Source: {result.originalFilename} ({formatBytes(result.inputSize)})
              </div>
            </div>
          </div>
          <span className="badge badge-success">{formatBytes(result.outputSize)}</span>
        </div>

        <div className="result-summary-meta">
          <span className="badge badge-accent">.{result.sourceFormat?.toUpperCase()}</span>
          <ArrowRight size={13} />
          <span className="badge badge-success">.{result.targetFormat?.toUpperCase()}</span>
          <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: '5px', color: 'var(--text-muted)' }}>
            <Clock size={12} />
            <span>Auto-purged in 60 min</span>
          </span>
        </div>
      </div>

      <div className="download-actions">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => setPreviewOpen(true)}
          title="Preview the converted file before downloading"
        >
          <Eye size={15} />
          <span>Preview</span>
        </button>

        <a
          href={downloadUrl}
          download={result.convertedFilename}
          className="btn btn-primary"
        >
          <Download size={15} />
          <span>Download File</span>
        </a>

        <button
          type="button"
          className="btn btn-ghost"
          onClick={onConvertAnother}
        >
          <RefreshCw size={14} />
          <span>Convert Another</span>
        </button>
      </div>

      <FilePreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        fileData={{
          id: publicId,
          filename: result.convertedFilename,
          targetFormat: result.targetFormat,
          originalFilename: result.originalFilename,
          size: result.outputSize
        }}
      />
    </div>
  );
}
