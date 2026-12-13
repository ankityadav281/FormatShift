import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { AlertCircle, ArrowRight, File as FileIcon, RefreshCw, UploadCloud, X } from 'lucide-react';

const MAX_SIZE_MB = 50;

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

const FileUploader = forwardRef(function FileUploader(
  {
    onFileSelected,
    selectedFile,
    onRemoveFile,
    supportedExtensions = [],
    selectedRoute = null,
    onClearRoute = null
  },
  ref
) {
  const [isDragging, setIsDragging] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const fileInputRef = useRef(null);
  const dropzoneRef = useRef(null);

  useImperativeHandle(ref, () => ({
    focusDropzone() {
      dropzoneRef.current?.focus();
    },
    openPicker() {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
        fileInputRef.current.click();
      }
    }
  }));

  useEffect(() => {
    if (selectedFile && selectedFile.type && selectedFile.type.startsWith('image/')) {
      const url = URL.createObjectURL(selectedFile);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    }
    setPreviewUrl(null);
  }, [selectedFile]);

  const validateAndSelect = (file) => {
    setErrorMessage(null);
    if (!file) return;

    // 1. Zero-byte check
    if (file.size === 0) {
      setErrorMessage('The selected file is empty (0 B). Please choose a valid file.');
      return;
    }

    // 2. Size limit check
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      setErrorMessage(
        `File exceeds limit (${formatBytes(file.size)}). Maximum supported file size is ${MAX_SIZE_MB} MB.`
      );
      return;
    }

    // 3. Extension check
    const parts = file.name.split('.');
    const ext = parts.length > 1 ? parts.pop().toLowerCase() : '';
    if (supportedExtensions.length > 0 && !supportedExtensions.includes(ext)) {
      setErrorMessage(
        `Format ".${ext || 'unknown'}" is not supported. Please select a supported document, image, spreadsheet, audio, video, or archive file.`
      );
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

  const fileExt = selectedFile?.name?.split('.').pop()?.toUpperCase() || 'FILE';

  return (
    <div className="file-uploader-wrapper">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleInputChange}
        style={{ display: 'none' }}
        aria-hidden="true"
      />

      {selectedRoute && (
        <div className="active-route-bar">
          <div className="active-route-label">
            <span className="mono" style={{ fontWeight: 600 }}>
              {selectedRoute.from === 'any' ? 'ANY' : `.${selectedRoute.from.toUpperCase()}`}
            </span>
            <ArrowRight size={13} />
            <span className="mono" style={{ fontWeight: 600 }}>
              .{selectedRoute.to.toUpperCase()}
            </span>
            <span style={{ color: 'var(--text-secondary)' }}>
              {selectedFile
                ? 'Target format applied where compatible'
                : `Drop a ${selectedRoute.from === 'any' ? 'supported' : `.${selectedRoute.from.toUpperCase()}`} file to convert`}
            </span>
          </div>
          {onClearRoute && (
            <button
              type="button"
              className="active-route-clear"
              onClick={onClearRoute}
              aria-label="Clear selected conversion route"
            >
              <X size={13} />
              <span>Clear</span>
            </button>
          )}
        </div>
      )}

      {errorMessage && (
        <div className="alert alert-danger" role="alert" style={{ marginBottom: '12px' }}>
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>{errorMessage}</span>
        </div>
      )}

      {!selectedFile ? (
        <div
          ref={dropzoneRef}
          className={`dropzone ${isDragging ? 'active' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={handleBrowseClick}
          onKeyDown={handleKeyDown}
          tabIndex={0}
          role="button"
          aria-label="Upload file dropzone. Press Enter or click to browse, or drag and drop a file."
        >
          <div className="dropzone-icon">
            <UploadCloud size={22} />
          </div>

          <div className="dropzone-copy">
            <h2 className="dropzone-title">
              {selectedRoute && selectedRoute.from !== 'any'
                ? `Drop your .${selectedRoute.from.toUpperCase()} file here`
                : 'Drop a file here to convert'}
            </h2>
            <p className="dropzone-desc">
              Drag and drop from your desktop, or browse local storage
            </p>
          </div>

          <div className="dropzone-cta-row">
            <button
              type="button"
              className="btn btn-primary"
              onClick={(e) => {
                e.stopPropagation();
                handleBrowseClick();
              }}
            >
              Select File
            </button>
          </div>

          <div className="dropzone-meta-row">
            <span>MAX {MAX_SIZE_MB}MB</span>
            <span className="dropzone-meta-sep">/</span>
            <span>DOCS · IMAGES · SHEETS · AUDIO · VIDEO · ZIP</span>
            <span className="dropzone-meta-sep">/</span>
            <span>AUTO-PURGE 60M</span>
          </div>
        </div>
      ) : (
        <div className="file-info-card">
          <div className="file-info-details">
            {previewUrl ? (
              <img src={previewUrl} alt="Selected file preview" className="file-thumbnail" />
            ) : (
              <div className="file-icon-badge">
                <FileIcon size={18} />
              </div>
            )}
            <div className="file-info-text">
              <div className="file-name" title={selectedFile.name}>
                {selectedFile.name}
              </div>
              <div className="file-meta">
                <span>{formatBytes(selectedFile.size)}</span>
                <span>·</span>
                <span className="badge badge-accent">.{fileExt}</span>
                <span>·</span>
                <span className="badge badge-success">Validated</span>
              </div>
            </div>
          </div>

          <div className="file-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleBrowseClick}
              title="Replace selected file"
            >
              <RefreshCw size={13} />
              <span>Replace</span>
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={onRemoveFile}
              title="Remove selected file"
            >
              <X size={13} />
              <span>Remove</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
});

export default FileUploader;
