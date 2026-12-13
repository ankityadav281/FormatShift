import React, { useRef, useState, useEffect } from 'react';
import { UploadCloud, File, X, AlertCircle, Image as ImageIcon } from 'lucide-react';

const MAX_SIZE_MB = 50;

function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export default function FileUploader({ onFileSelected, selectedFile, onRemoveFile, supportedExtensions = [] }) {
  const [isDragging, setIsDragging] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (selectedFile && selectedFile.type && selectedFile.type.startsWith('image/')) {
      const url = URL.createObjectURL(selectedFile);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    } else {
      setPreviewUrl(null);
    }
  }, [selectedFile]);

  const validateAndSelect = (file) => {
    setErrorMessage(null);
    if (!file) return;

    // 1. Zero-byte check
    if (file.size === 0) {
      setErrorMessage('The selected file is empty (0 bytes). Please choose a valid file.');
      return;
    }

    // 2. Size limit check
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      setErrorMessage(`File is too large (${formatBytes(file.size)}). Maximum supported file size is ${MAX_SIZE_MB}MB.`);
      return;
    }

    // 3. Extension check
    const ext = file.name.split('.').pop().toLowerCase();
    if (supportedExtensions.length > 0 && !supportedExtensions.includes(ext)) {
      setErrorMessage(`The format ".${ext}" is not supported. Please select an image, document, spreadsheet, audio, video, or archive file.`);
      return;
    }

    onFileSelected(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndSelect(e.dataTransfer.files[0]);
    }
  };

  const handleInputChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndSelect(e.target.files[0]);
    }
  };

  const handleBrowseClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleBrowseClick();
    }
  };

  return (
    <div className="file-uploader-wrapper">
      {errorMessage && (
        <div className="alert alert-danger" role="alert" style={{ marginBottom: '1.25rem' }}>
          <AlertCircle size={18} />
          <span>{errorMessage}</span>
        </div>
      )}

      {!selectedFile ? (
        <div
          className={`dropzone ${isDragging ? 'active' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={handleBrowseClick}
          onKeyDown={handleKeyDown}
          tabIndex={0}
          role="button"
          aria-label="Upload file dropzone. Click or drag a file to convert."
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleInputChange}
            style={{ display: 'none' }}
          />
          <div className="dropzone-icon">
            <UploadCloud size={36} />
          </div>
          <div>
            <h3 className="dropzone-title">Drag & drop your file here</h3>
            <p className="dropzone-desc">or click anywhere to browse from your device</p>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={(e) => {
              e.stopPropagation();
              handleBrowseClick();
            }}
          >
            Browse Files
          </button>
          <div className="dropzone-footer-info">
            <span>Supports Images, PDF, Word, CSV, Excel, Audio, Video up to {MAX_SIZE_MB}MB</span>
            <span className="privacy-pill">🔒 100% Private • Auto-deleted after 60 min</span>
          </div>
        </div>
      ) : (
        <div className="file-info-card">
          <div className="file-info-details">
            {previewUrl ? (
              <img src={previewUrl} alt="Thumbnail preview" className="file-thumbnail" />
            ) : (
              <div className="file-icon-badge">
                <File size={26} />
              </div>
            )}
            <div>
              <div className="file-name" title={selectedFile.name}>
                {selectedFile.name}
              </div>
              <div className="file-meta">
                <span>{formatBytes(selectedFile.size)}</span>
                <span>•</span>
                <span className="badge badge-primary">{selectedFile.name.split('.').pop().toUpperCase()}</span>
                <span>•</span>
                <span className="text-success-badge">Ready for conversion</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={onRemoveFile}
            title="Remove selected file"
          >
            <X size={16} /> Remove File
          </button>
        </div>
      )}
    </div>
  );
}
