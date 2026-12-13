import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Lock,
  Zap,
  CheckCircle2,
  ArrowRight,
  FileText,
  Image as ImageIcon,
  Sparkles,
  Layers,
  Clock,
  HardDrive
} from 'lucide-react';
import FileUploader from '../components/FileUploader';
import FormatSelector from '../components/FormatSelector';
import ConversionProgress from '../components/ConversionProgress';
import DownloadResult from '../components/DownloadResult';
import ConverterCard from '../components/ConverterCard';
import FAQ from '../components/FAQ';
import { conversionService, sessionHistoryService } from '../services/api';

export default function Home() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadedMeta, setUploadedMeta] = useState(null);
  const [supportedFormats, setSupportedFormats] = useState([]);
  const [categories, setCategories] = useState([]);
  const [targetFormat, setTargetFormat] = useState('');
  const [conversionState, setConversionState] = useState('idle'); // idle | uploading | converting | completed | error
  const [progressStatus, setProgressStatus] = useState('');
  const [errorMessage, setErrorMessage] = useState(null);
  const [conversionResult, setConversionResult] = useState(null);

  const converterBoxRef = useRef(null);

  // Fetch supported metadata from backend on mount
  useEffect(() => {
    async function fetchMetadata() {
      try {
        const res = await conversionService.getSupported();
        if (res.success && res.data) {
          setCategories(res.data.categories || []);
          const allInputs = Object.keys(res.data.conversionMap || {});
          setSupportedFormats(allInputs);
        }
      } catch (err) {
        console.error('Failed to load supported formats:', err);
      }
    }
    fetchMetadata();
  }, []);

  const handleFileSelected = async (file) => {
    setSelectedFile(file);
    setConversionState('uploading');
    setProgressStatus('Uploading & validating file signature...');
    setErrorMessage(null);

    try {
      const res = await conversionService.uploadFile(file);
      if (res.success && res.file) {
        setUploadedMeta(res.file);
        // Pre-select first supported target format
        if (res.file.supportedTargets && res.file.supportedTargets.length > 0) {
          setTargetFormat(res.file.supportedTargets[0]);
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

  const scrollToConverter = () => {
    if (converterBoxRef.current) {
      converterBoxRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="home-page">
      {/* 1. Hero Section */}
      <section className="hero-section">
        <div className="container">
          <div className="hero-badge">
            <Sparkles size={16} /> 100% Free • No Account Required
          </div>
          <h1 className="hero-title">
            Your Files. Any Format. <span className="gradient-text">One Simple Tool.</span>
          </h1>
          <p className="hero-subtitle">
            Convert documents, images, spreadsheets, audio, and video in just a few clicks. No account required.
          </p>

          {/* Central Interactive Converter Card */}
          <div className="converter-container" ref={converterBoxRef}>
            {conversionState === 'completed' ? (
              <DownloadResult result={conversionResult} onConvertAnother={handleConvertAnother} />
            ) : conversionState === 'converting' || conversionState === 'uploading' || conversionState === 'error' ? (
              <ConversionProgress
                statusMessage={progressStatus}
                errorMessage={conversionState === 'error' ? errorMessage : null}
                onRetry={handleRetryConversion}
              />
            ) : (
              <>
                <FileUploader
                  selectedFile={selectedFile}
                  onFileSelected={handleFileSelected}
                  onRemoveFile={handleRemoveFile}
                  supportedExtensions={supportedFormats}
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

          {/* Hero Bottom Utility Bar */}
          <div className="hero-features-bar">
            <div className="feature-item">
              <Lock size={18} color="var(--primary)" />
              <span>No Account or Sign-Up Required</span>
            </div>
            <div className="feature-item">
              <Clock size={18} color="var(--primary)" />
              <span>Files Auto-Deleted in 60 Minutes</span>
            </div>
            <div className="feature-item">
              <HardDrive size={18} color="var(--primary)" />
              <span>Up to 50 MB Maximum File Size</span>
            </div>
            <div className="feature-item">
              <Link to="/converters" className="browse-all-link">
                Browse All Converters <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. How It Works Section */}
      <section id="how-it-works" className="section-padded">
        <div className="container">
          <div className="section-header">
            <span className="section-eyebrow">EFFORTLESS CONVERSION</span>
            <h2 className="section-title">How It Works in 3 Simple Steps</h2>
            <p className="section-subtitle">
              Convert any document, image, spreadsheet, audio, or video without technical hassle.
            </p>
          </div>

          <div className="how-it-works-grid">
            <div className="step-card">
              <div className="step-number">1</div>
              <h3 className="step-title">Upload your file</h3>
              <p className="step-desc">
                Drag and drop your file or click Browse. FormatShift validates file signatures instantly and securely.
              </p>
            </div>

            <div className="step-card">
              <div className="step-number">2</div>
              <h3 className="step-title">Choose the output format</h3>
              <p className="step-desc">
                Pick from strictly verified target formats matched specifically to your uploaded file type.
              </p>
            </div>

            <div className="step-card">
              <div className="step-number">3</div>
              <h3 className="step-title">Convert and download</h3>
              <p className="step-desc">
                Click convert, watch our high-speed engine process your file genuinely, and download your result immediately.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Supported Converter Cards Section */}
      <section className="section-padded bg-subtle" id="converters">
        <div className="container">
          <div className="section-header">
            <span className="section-eyebrow">VERIFIED ENGINES</span>
            <h2 className="section-title">Supported File Converters</h2>
            <p className="section-subtitle">
              Genuinely implemented conversion tools organized by category. Only verified working converters are displayed.
            </p>
          </div>

          <div className="converters-grid">
            {categories.map((category) => (
              <ConverterCard
                key={category.id}
                category={category}
                onSelectCategory={scrollToConverter}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 4. Why Choose FormatShift Section */}
      <section id="features" className="section-padded">
        <div className="container">
          <div className="section-header">
            <span className="section-eyebrow">WHY FORMATSHIFT</span>
            <h2 className="section-title">Engineered for Privacy, Speed & Precision</h2>
            <p className="section-subtitle">
              Built from the ground up for modern users who want clean, dependable conversions without tracking or sign-ups.
            </p>
          </div>

          <div className="why-choose-grid">
            <div className="why-card">
              <div className="why-icon-box">
                <Lock size={24} />
              </div>
              <h3 className="why-title">Zero Account Requirement</h3>
              <p className="why-desc">
                No sign-up forms, no password requirements, no confirmation emails, and no credit cards. Start converting the second you land on the site.
              </p>
            </div>

            <div className="why-card">
              <div className="why-icon-box">
                <ShieldCheck size={24} />
              </div>
              <h3 className="why-title">Automatic 60-Minute Cleanup</h3>
              <p className="why-desc">
                Your privacy is paramount. An automated background cleanup daemon sweeps storage every 10 minutes, permanently deleting expired files.
              </p>
            </div>

            <div className="why-card">
              <div className="why-icon-box">
                <Zap size={24} />
              </div>
              <h3 className="why-title">Genuine Backend Processing</h3>
              <p className="why-desc">
                Never simulated. We execute real transcoding with Sharp, PDFKit, ExcelJS, and FFmpeg for maximum output fidelity.
              </p>
            </div>

            <div className="why-card">
              <div className="why-icon-box">
                <Layers size={24} />
              </div>
              <h3 className="why-title">Deep Content Validation</h3>
              <p className="why-desc">
                Every upload undergoes magic-byte binary header inspection to protect against malformed files, extension spoofing, and decompression bombs.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Privacy and Security Section */}
      <section className="section-padded bg-subtle" id="privacy-section">
        <div className="container">
          <div className="privacy-highlight-box">
            <div className="privacy-highlight-header">
              <ShieldCheck size={36} color="var(--primary)" />
              <div>
                <h3 style={{ fontSize: '1.4rem', fontWeight: '800', marginBottom: '0.25rem' }}>
                  Our Privacy & Retention Policy
                </h3>
                <p style={{ color: 'var(--text-muted)', margin: 0 }}>
                  Transparent, verifiable, and designed to leave zero digital footprint.
                </p>
              </div>
            </div>

            <div className="privacy-points-grid">
              <div className="privacy-point">
                <strong>Private Temporary Storage:</strong> Files are stored in non-public directories accessible only via cryptographic unguessable UUIDs.
              </div>
              <div className="privacy-point">
                <strong>Strict Automatic Deletion:</strong> Uploads and converted files are purged from disk after 60 minutes.
              </div>
              <div className="privacy-point">
                <strong>No Data Harvesting:</strong> We do not log IP addresses to user accounts, sell data, or inspect document contents.
              </div>
              <div className="privacy-point">
                <strong>Isolated Sandboxing:</strong> Conversion processes execute with tight timeouts and memory boundaries to safeguard stability.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Frequently Asked Questions Section */}
      <section id="faq" className="section-padded">
        <div className="container" style={{ maxWidth: '840px' }}>
          <div className="section-header">
            <span className="section-eyebrow">COMMON QUESTIONS</span>
            <h2 className="section-title">Frequently Asked Questions</h2>
            <p className="section-subtitle">
              Clear answers regarding our anonymous converter, privacy practices, and supported formats.
            </p>
          </div>

          <FAQ />
        </div>
      </section>
    </div>
  );
}
