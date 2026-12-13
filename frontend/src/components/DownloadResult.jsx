import React, { useState } from 'react';
import { CheckCircle2, Download, RefreshCw, FileCheck, Eye, ShieldCheck } from 'lucide-react';
import { conversionService } from '../services/api';
import FilePreviewModal from './FilePreviewModal';

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export default function DownloadResult({ result, onConvertAnother }) {
  const [previewOpen, setPreviewOpen] = useState(false);

  if (!result) return null;

  const publicId = result.publicConversionId || result.conversionId || result.id;
  const downloadUrl = conversionService.getDownloadUrl(publicId);

  return (
    <div className="download-result-card">
      <div className="success-badge-icon">
        <CheckCircle2 size={36} />
      </div>

      <div>
        <h3 style={{ fontSize: '1.4rem', fontWeight: '800', color: 'var(--text-main)', marginBottom: '0.35rem' }}>
          Conversion Complete!
        </h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
          Your converted file has been safely generated and is ready for download.
        </p>
      </div>

      <div
        style={{
          width: '100%',
          background: 'var(--bg-main)',
          padding: '1.25rem',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border)',
          textAlign: 'left'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <FileCheck size={26} color="var(--success)" />
            <div>
              <div style={{ fontWeight: '700', fontSize: '1.05rem', color: 'var(--text-main)' }}>
                {result.convertedFilename}
              </div>
              <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)' }}>
                Original: {result.originalFilename} ({formatBytes(result.inputSize)})
              </div>
            </div>
          </div>
          <span className="badge badge-success">
            {formatBytes(result.outputSize)}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.825rem', color: 'var(--text-muted)' }}>
          <span className="badge badge-primary">.{result.sourceFormat?.toUpperCase()}</span>
          <span>➔</span>
          <span className="badge badge-success">.{result.targetFormat?.toUpperCase()}</span>
          <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <ShieldCheck size={14} color="var(--primary)" /> Auto-expires in 60 mins
          </span>
        </div>
      </div>

      {/* Action Buttons */}
      <div
        className="download-actions"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.75rem',
          justifyContent: 'center',
          width: '100%'
        }}
      >
        <button
          type="button"
          className="btn btn-secondary btn-lg"
          onClick={() => setPreviewOpen(true)}
          style={{
            gap: '0.6rem',
            borderColor: 'var(--primary)',
            color: 'var(--primary)',
            backgroundColor: '#ffffff'
          }}
          title="Preview the converted file before downloading"
        >
          <Eye size={20} />
          View Converted File
        </button>

        <a
          href={downloadUrl}
          download={result.convertedFilename}
          className="btn btn-primary btn-lg"
          style={{ gap: '0.6rem' }}
        >
          <Download size={20} />
          Download File
        </a>

        <button
          type="button"
          className="btn btn-secondary btn-lg"
          onClick={onConvertAnother}
          style={{ gap: '0.6rem' }}
        >
          <RefreshCw size={18} />
          Convert Another
        </button>
      </div>

      {/* Modal Preview */}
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
