import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowRight, Clock, Cpu, HardDrive, UserCheck } from 'lucide-react';
import FileUploader from '../components/FileUploader';
import FormatSelector from '../components/FormatSelector';
import ConversionProgress from '../components/ConversionProgress';
import DownloadResult from '../components/DownloadResult';
import FormatMatrix from '../components/FormatMatrix';
import PrivacyBento from '../components/PrivacyBento';
import FAQ from '../components/FAQ';
import { conversionService, sessionHistoryService } from '../services/api';

const QUICK_SHORTCUTS = [
  { from: 'pdf', to: 'docx' },
  { from: 'docx', to: 'pdf' },
  { from: 'png', to: 'webp' },
  { from: 'jpg', to: 'png' },
  { from: 'mp4', to: 'mp3' },
  { from: 'csv', to: 'xlsx' }
];

export default function Home() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadedMeta, setUploadedMeta] = useState(null);
  const [supportedFormats, setSupportedFormats] = useState([]);
  const [conversionMap, setConversionMap] = useState({});
  const [categories, setCategories] = useState([]);
  const [metadataLoading, setMetadataLoading] = useState(true);
  const [targetFormat, setTargetFormat] = useState('');
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [conversionState, setConversionState] = useState('idle'); // idle | uploading | converting | completed | error
  const [uploadProgress, setUploadProgress] = useState(0);
  const [progressStatus, setProgressStatus] = useState('');
  const [errorMessage, setErrorMessage] = useState(null);
  const [conversionResult, setConversionResult] = useState(null);

  const converterBoxRef = useRef(null);
  const fileUploaderRef = useRef(null);
  const location = useLocation();

  // Fetch supported metadata from backend on mount
  useEffect(() => {
    async function fetchMetadata() {
      try {
        const res = await conversionService.getSupported();
        if (res.success && res.data) {
          const map = res.data.conversionMap || {};
          setConversionMap(map);
          setCategories(res.data.categories || []);
          setSupportedFormats(Object.keys(map));
        }
      } catch (err) {
        console.error('Failed to load supported formats:', err);
      } finally {
        setMetadataLoading(false);
      }
    }
    fetchMetadata();
  }, []);

  // Support route pre-selection passed from /converters
  useEffect(() => {
    const incomingRoute = location.state?.preselectedRoute;
    if (incomingRoute?.from && incomingRoute?.to) {
      setSelectedRoute(incomingRoute);
      setTimeout(() => {
        converterBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        fileUploaderRef.current?.focusDropzone();
      }, 80);
    }
  }, [location.state]);

  const verifiedShortcuts = useMemo(() => {
    if (Object.keys(conversionMap).length === 0) return QUICK_SHORTCUTS;
    return QUICK_SHORTCUTS.filter(
      (s) => Array.isArray(conversionMap[s.from]) && conversionMap[s.from].includes(s.to)
    );
  }, [conversionMap]);

  const handleSelectRoute = (route) => {
    setSelectedRoute(route);

    // If a file is already uploaded and supports the selected target, apply it directly
    if (uploadedMeta && Array.isArray(uploadedMeta.supportedTargets)) {
      if (uploadedMeta.supportedTargets.includes(route.to)) {
        setTargetFormat(route.to);
      }
    }

    // Reset completed/error state so the user returns to the upload workspace cleanly
    if (conversionState === 'completed' || conversionState === 'error') {
      setSelectedFile(null);
      setUploadedMeta(null);
      setConversionResult(null);
      setErrorMessage(null);
      setConversionState('idle');
    }

    converterBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => {
      fileUploaderRef.current?.focusDropzone();
    }, 260);
  };

  const handleFileSelected = async (file) => {
    setSelectedFile(file);
    setConversionState('uploading');
    setUploadProgress(0);
    setProgressStatus(`Uploading & validating ${file.name}...`);
    setErrorMessage(null);

    try {
      const res = await conversionService.uploadFile(file, (percent) => {
        setUploadProgress(percent);
      });

      if (res.success && res.file) {
        setUploadedMeta(res.file);
        const targets = res.file.supportedTargets || [];
        if (selectedRoute && targets.includes(selectedRoute.to)) {
          setTargetFormat(selectedRoute.to);
        } else if (targets.length > 0) {
          setTargetFormat(targets[0]);
        }
        setConversionState('idle');
      } else {
        throw new Error(res.message || 'File upload failed');
      }
    } catch (err) {
      console.error('Upload error:', err);
      setConversionState('error');
      setErrorMessage(
        err.userFriendlyMessage ||
          err.response?.data?.error?.message ||
          err.response?.data?.message ||
          'Failed to upload and validate file. Please try another file.'
      );
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setUploadedMeta(null);
    setTargetFormat('');
    setUploadProgress(0);
    setConversionState('idle');
    setErrorMessage(null);
    setConversionResult(null);
  };

  const handleConvertNow = async () => {
    if (!uploadedMeta || !targetFormat || conversionState === 'converting') return;

    setConversionState('converting');
    setProgressStatus(`Converting ${uploadedMeta.originalFilename} to .${targetFormat.toUpperCase()}...`);
    setErrorMessage(null);

    try {
      const payload = {
        storageKey: uploadedMeta.storageKey,
        originalFilename: uploadedMeta.originalFilename,
        targetFormat
      };

      const res = await conversionService.convert(payload);
      if (res.success && res.data) {
        setConversionResult(res.data);
        setConversionState('completed');

        // Store anonymous session history locally in sessionStorage
        sessionHistoryService.addLocalHistory({
          id: res.data.conversionId || res.data.publicConversionId,
          publicConversionId: res.data.publicConversionId || res.data.conversionId,
          originalFilename: res.data.originalFilename,
          convertedFilename: res.data.convertedFilename,
          sourceFormat: res.data.sourceFormat,
          targetFormat: res.data.targetFormat,
          inputSize: res.data.inputSize,
          outputSize: res.data.outputSize,
          status: 'completed',
          createdAt: res.data.completedAt || new Date().toISOString()
        });
      } else {
        throw new Error(res.message || 'Conversion failed');
      }
    } catch (err) {
      console.error('Conversion execution error:', err);
      setConversionState('error');
      setErrorMessage(
        err.userFriendlyMessage ||
          err.response?.data?.error?.message ||
          err.response?.data?.message ||
          'Unable to complete conversion. The file may be corrupt or encrypted.'
      );
    }
  };

  const handleRetryConversion = () => {
    setConversionState('idle');
    setErrorMessage(null);
  };

  const handleConvertAnother = () => {
    handleRemoveFile();
  };

  return (
    <div className="home-page">
      {/* 1. Hero & Interactive Conversion Workspace */}
      <section className="hero-section">
        <div className="container">
          <div className="hero-header">
            <div className="hero-kicker">
              <span className="hero-kicker-dot" aria-hidden="true" />
              <span>ANONYMOUS FILE CONVERSION UTILITY</span>
            </div>
            <h1 className="hero-title">Convert Files. Keep Your Privacy.</h1>
            <p className="hero-subtitle">
              Fast, secure, anonymous file conversion. No account required. Your files are automatically deleted after processing.
            </p>
          </div>

          <div className="workspace-shell">
            <div className="converter-container" ref={converterBoxRef}>
              {conversionState === 'completed' ? (
                <DownloadResult result={conversionResult} onConvertAnother={handleConvertAnother} />
              ) : conversionState === 'converting' ||
                conversionState === 'uploading' ||
                conversionState === 'error' ? (
                <ConversionProgress
                  statusMessage={progressStatus}
                  uploadProgress={uploadProgress}
                  isUploading={conversionState === 'uploading'}
                  errorMessage={conversionState === 'error' ? errorMessage : null}
                  onRetry={handleRetryConversion}
                />
              ) : (
                <>
                  <FileUploader
                    ref={fileUploaderRef}
                    selectedFile={selectedFile}
                    onFileSelected={handleFileSelected}
                    onRemoveFile={handleRemoveFile}
                    supportedExtensions={supportedFormats}
                    selectedRoute={selectedRoute}
                    onClearRoute={() => setSelectedRoute(null)}
                  />

                  {uploadedMeta && (
                    <FormatSelector
                      availableFormats={uploadedMeta.supportedTargets || []}
                      selectedFormat={targetFormat}
                      onSelectFormat={setTargetFormat}
                      onConvertNow={handleConvertNow}
                      isConverting={conversionState === 'converting'}
                    />
                  )}
                </>
              )}
            </div>

            {/* Quick Conversion Shortcuts */}
            <div className="shortcuts-bar" aria-label="Quick conversion shortcuts">
              <span className="shortcuts-label">Quick routes:</span>
              {verifiedShortcuts.map((s) => {
                const isActive =
                  selectedRoute?.from === s.from && selectedRoute?.to === s.to;
                return (
                  <button
                    key={`${s.from}-${s.to}`}
                    type="button"
                    className={`shortcut-pill ${isActive ? 'active' : ''}`}
                    onClick={() => handleSelectRoute(s)}
                  >
                    <span>{s.from.toUpperCase()}</span>
                    <ArrowRight size={11} />
                    <span>{s.to.toUpperCase()}</span>
                  </button>
                );
              })}
            </div>

            {/* Compact Privacy Status Strip */}
            <div className="privacy-strip">
              <div className="privacy-strip-item">
                <UserCheck size={14} aria-hidden="true" />
                <span>Zero Sign-Up</span>
              </div>
              <div className="privacy-strip-item">
                <HardDrive size={14} aria-hidden="true" />
                <span>50MB Maximum File Size</span>
              </div>
              <div className="privacy-strip-item">
                <Clock size={14} aria-hidden="true" />
                <span>Auto-Purged in 60 Minutes</span>
              </div>
              <div className="privacy-strip-item">
                <Cpu size={14} aria-hidden="true" />
                <span>Sandboxed Execution</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Supported Converters — Interactive Format Matrix */}
      <section id="converters" className="section-block">
        <div className="container">
          <div className="section-head">
            <span className="section-eyebrow">FORMAT MATRIX</span>
            <h2 className="section-title">Supported File Converters</h2>
            <p className="section-subtitle">
              Find the format you need and start converting instantly.
            </p>
          </div>

          <FormatMatrix
            conversionMap={conversionMap}
            categories={categories}
            selectedRoute={selectedRoute}
            onSelectRoute={handleSelectRoute}
            loading={metadataLoading}
          />
        </div>
      </section>

      {/* 3. Privacy & Features — Asymmetric Bento Grid */}
      <section id="how-it-works" className="section-block">
        <div className="container">
          <div className="section-head">
            <span className="section-eyebrow">ARCHITECTURE & PRIVACY</span>
            <h2 className="section-title">Built for Speed. Designed for Privacy.</h2>
            <p className="section-subtitle">
              Verifiable backend isolation, transparent 60-minute retention, and zero tracking.
            </p>
          </div>

          <PrivacyBento />
        </div>
      </section>

      {/* 4. FAQ Section */}
      <section id="faq" className="section-block">
        <div className="container" style={{ maxWidth: '780px' }}>
          <div className="section-head">
            <span className="section-eyebrow">FAQ</span>
            <h2 className="section-title">Frequently Asked Questions</h2>
            <p className="section-subtitle">
              Answers about anonymous sessions, file retention, and conversion engines.
            </p>
          </div>

          <FAQ />
        </div>
      </section>
    </div>
  );
}
