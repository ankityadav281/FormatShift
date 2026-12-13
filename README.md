# FormatShift — Universal File Converter

FormatShift is a modern, responsive, full-stack file conversion web application built with **React.js**, **Node.js**, **Express.js**, and **MySQL**.

> **Crucial Requirement: 100% Anonymous Universal Access**  
> FormatShift works completely **without login, registration, sign-up, or user accounts**. Every visitor can upload files, select verified target formats, convert, and download results immediately.

---

## Table of Contents

1. [Features](#1-features)
2. [Technology Stack](#2-technology-stack)
3. [Project Architecture](#3-project-architecture)
4. [Supported Conversion Formats](#4-supported-conversion-formats)
5. [Database Architecture & Setup (MySQL)](#5-database-architecture--setup-mysql)
6. [Getting Started & Installation](#6-getting-started--installation)
   - [Prerequisites](#prerequisites)
   - [Environment Configuration](#environment-configuration)
   - [Backend Installation](#backend-installation)
   - [Frontend Installation](#frontend-installation)
7. [Running the Application](#7-running-the-application)
8. [Automated Testing Suite](#8-automated-testing-suite)
9. [RESTful API Specification](#9-restful-api-specification)
10. [Security & Abuse Prevention](#10-security--abuse-prevention)
11. [File Retention & Automatic Cleanup Policy](#11-file-retention--automatic-cleanup-policy)
12. [Troubleshooting & FAQ](#12-troubleshooting--faq)
13. [Production Deployment Guidance](#13-production-deployment-guidance)

---

## 1. Features

- **Zero-Account Instant Access**: Immediate conversion without passwords, forms, credit cards, or email verification.
- **Genuine Conversion Engine**: Real conversions powered by Sharp, PDFKit, pdf-lib, ExcelJS, docx, mammoth, and FFmpeg. **Never simulated or faked**.
- **Deep Content & Magic-Byte Validation**: Binary file signature detection prevents file extension spoofing, 0-byte files, corrupted archives, and decompression bombs.
- **Dynamic Output Target Selection**: Displays only verified, genuinely supported output formats for the uploaded file type.
- **Interactive File Preview**: Safely preview converted images, PDFs, plain text, and media inline before downloading.
- **CSV Formula Injection Mitigation**: Sanitizes spreadsheet cell outputs to prevent CSV injection / formula execution in Excel or Google Sheets.
- **Smart Transparency Handling**: Flattens transparent PNG/WebP images onto clean white backgrounds when converting to JPEG.
- **Session-Scoped Conversion History**: Browser-local session history (stored in `sessionStorage`) with a one-click "Clear History" option.
- **Automatic 60-Minute Cleanup Daemon**: Background cron sweeps temporary files and marks records expired every 10 minutes.
- **Abuse Prevention & Quotas**: Tiered rate limiters protect against upload flooding, automated spamming, and denial-of-service.
- **Fully Responsive Modern UI**: SaaS-quality interface built with React 19, CSS Grid, Flexbox, accessible ARIA attributes, and Lucide icons.

---

## 2. Technology Stack

### Frontend
- **React 19** with **Vite** fast build tooling
- **React Router v7** for accessible client-side routing
- **Axios** with global interceptors for anonymous session attribution
- **Lucide React** for icons
- **Modern CSS3** (CSS custom properties, fluid layout, responsive cards)

### Backend
- **Node.js (v18+)** & **Express.js** RESTful API
- **Multer** for multipart file streaming and size limits
- **Sharp** for hardware-accelerated image transformations (JPG, PNG, WebP, AVIF, TIFF)
- **PDFKit** & **pdf-lib** for document generation and image-to-PDF embedding
- **ExcelJS** & **csv-parser** for spreadsheet transformations (CSV <-> XLSX, CSV -> JSON)
- **docx** & **mammoth** for Microsoft Word (.docx) document synthesis and parsing
- **fluent-ffmpeg** & **@ffmpeg-installer/ffmpeg** for bundled audio/video transcoding (WAV <-> MP3, MP4 -> MP3)
- **Archiver** & **Adm-Zip** for ZIP archive creation and inspection
- **Helmet** & **express-rate-limit** for HTTP headers and quota enforcement

### Database
- **MySQL (v8.0+)** with connection pooling (`mysql2/promise`)
- Parameterized SQL queries for complete SQL injection immunity
- Resilient in-memory fallback mode for quick testing environments

---

## 3. Project Architecture

```
FormatShift/
│
├── backend/                       # Node.js & Express REST Backend
│   ├── src/
│   │   ├── config/
│   │   │   └── database.js        # MySQL connection pool & resilient query wrapper
│   │   ├── controllers/
│   │   │   └── conversionController.js # Upload, convert, status, download, delete
│   │   ├── middleware/
│   │   │   ├── uploadMiddleware.js# Multer storage, size limits, extension allowlist
│   │   │   ├── rateLimitMiddleware.js # Global, upload, and conversion rate limits
│   │   │   └── errorMiddleware.js # Centralized safe JSON error handler
│   │   ├── converters/
│   │   │   ├── imageConverter.js  # Sharp image transformation & transparency policy
│   │   │   ├── pdfConverter.js    # PDFKit & pdf-lib PDF engines
│   │   │   ├── documentConverter.js # Word DOCX, TXT, PDF parsing & LibreOffice bridge
│   │   │   ├── spreadsheetConverter.js # ExcelJS & CSV with formula injection defense
│   │   │   ├── audioConverter.js  # Bundled FFmpeg audio transcoding
│   │   │   └── archiveConverter.js# Archiver ZIP compression & extraction
│   │   ├── services/
│   │   │   ├── conversionRegistry.js # Supported pairs & system tool discovery
│   │   │   ├── conversionService.js  # Conversion job orchestration & storage resolution
│   │   │   ├── storageService.js     # Path traversal protection & file lifecycle
│   │   │   └── cleanupService.js     # Periodic retention cleanup daemon
│   │   ├── utils/
│   │   │   ├── fileValidation.js  # Magic-byte detection & file integrity checks
│   │   │   └── filenameUtils.js   # Filename traversal sanitization
│   │   ├── routes/
│   │   │   ├── conversionRoutes.js# REST endpoints for conversions
│   │   │   ├── historyRoutes.js   # Anonymous session history routes
│   │   │   └── healthRoutes.js    # Health check & engine discovery
│   │   ├── app.js                 # Express application & middleware assembly
│   │   └── server.js              # Server entry point & graceful shutdown
│   ├── storage/
│   │   ├── uploads/               # Private temporary upload storage
│   │   └── converted/             # Private converted output storage
│   └── tests/
│       ├── run-tests.js           # Unit & converter test suite
│       └── test-e2e.js            # End-to-end API integration tests
│
├── database/
│   └── schema.sql                 # MySQL relational database schema
│
├── frontend/                      # React & Vite Frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx         # Accessible navigation & CTA
│   │   │   ├── Footer.jsx         # Footer with privacy & format links
│   │   │   ├── FileUploader.jsx   # Drag & drop upload card with preview
│   │   │   ├── FormatSelector.jsx # Dynamic verified format selector
│   │   │   ├── ConversionProgress.jsx # Real-time conversion spinner & status
│   │   │   ├── DownloadResult.jsx # Result card with download & preview actions
│   │   │   ├── ConverterCard.jsx  # Category catalog cards with inputs & outputs
│   │   │   ├── ErrorMessage.jsx   # Error banner with retry option
│   │   │   ├── FAQ.jsx            # Interactive accessible accordion FAQ
│   │   │   └── FilePreviewModal.jsx # Full-screen modal for PDF/image/text preview
│   │   ├── pages/
│   │   │   ├── Home.jsx           # Main converter page & marketing sections
│   │   │   ├── Converters.jsx     # All Converters directory with search
│   │   │   ├── History.jsx        # Session-scoped recent conversions view
│   │   │   ├── Privacy.jsx        # Privacy policy & retention explanation
│   │   │   └── NotFound.jsx       # 404 page
│   │   ├── services/
│   │   │   └── api.js             # Axios client with anonymous session headers
│   │   ├── styles/
│   │   │   ├── global.css         # CSS design tokens & base resets
│   │   │   ├── components.css     # Component & layout styles
│   │   │   └── responsive.css     # Tablet and mobile media queries
│   │   ├── App.jsx                # Client application routes
│   │   └── main.jsx               # React DOM entry point
│   └── package.json
│
├── .env.example                   # Root environment configuration template
└── README.md
```

---

## 4. Supported Conversion Formats

| Category | Input Formats | Output Formats | Processing Engine |
| :--- | :--- | :--- | :--- |
| **Images** | `JPG`, `PNG`, `WEBP`, `AVIF`, `TIFF`, `GIF`, `SVG` | `PNG`, `JPG`, `WEBP`, `AVIF`, `TIFF`, `PDF`, `ZIP` | **Sharp** (Hardware-accelerated) |
| **Documents** | `TXT`, `DOCX`, `PDF`, `PPTX`* | `PDF`, `DOCX`, `TXT`, `ZIP` | **PDFKit**, **docx**, **mammoth**, **pdf-parse** |
| **Spreadsheets**| `CSV`, `XLSX` | `XLSX`, `CSV`, `JSON`, `ZIP` | **ExcelJS** & **csv-parser** |
| **Audio** | `WAV`, `MP3` | `MP3`, `WAV`, `OGG`, `ZIP` | **FFmpeg** (Bundled via installer) |
| **Video** | `MP4`, `WEBM` | `MP3` (Audio stream extraction), `ZIP` | **FFmpeg** (Bundled via installer) |
| **Archive** | Any single file | `ZIP` | **Archiver** |

*\*PPTX presentation to PDF conversions utilize headless LibreOffice if installed on the host.*

---

## 5. Database Architecture & Setup (MySQL)

FormatShift uses MySQL to store anonymous conversion metadata and file references.

### Schema Definition (`database/schema.sql`)

```sql
CREATE DATABASE IF NOT EXISTS `formatshift_db`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `formatshift_db`;

-- Anonymous conversions table
CREATE TABLE IF NOT EXISTS `conversions` (
  `id` VARCHAR(36) PRIMARY KEY,
  `public_conversion_id` VARCHAR(64) NOT NULL UNIQUE,
  `session_reference` VARCHAR(64) NULL,
  `original_filename` VARCHAR(255) NOT NULL,
  `source_format` VARCHAR(50) NOT NULL,
  `target_format` VARCHAR(50) NOT NULL,
  `input_size` BIGINT NOT NULL,
  `output_size` BIGINT NULL,
  `status` ENUM('pending', 'uploading', 'validating', 'processing', 'completed', 'failed', 'expired', 'cancelled') DEFAULT 'pending',
  `safe_error_code` VARCHAR(100) NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `completed_at` TIMESTAMP NULL,
  `expires_at` TIMESTAMP NULL,
  INDEX `idx_conversions_public_id` (`public_conversion_id`),
  INDEX `idx_conversions_session_ref` (`session_reference`),
  INDEX `idx_conversions_status` (`status`),
  INDEX `idx_conversions_expires_at` (`expires_at`),
  INDEX `idx_conversions_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Private internal file mapping
CREATE TABLE IF NOT EXISTS `conversion_files` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `conversion_id` VARCHAR(36) NOT NULL,
  `storage_key` VARCHAR(255) NOT NULL,
  `file_role` ENUM('input', 'output') NOT NULL,
  `file_size` BIGINT NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_conversion_files_conversion`
    FOREIGN KEY (`conversion_id`) REFERENCES `conversions` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  INDEX `idx_files_conversion_id` (`conversion_id`),
  INDEX `idx_files_storage_key` (`storage_key`),
  INDEX `idx_files_role` (`file_role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## 6. Getting Started & Installation

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **MySQL**: v8.0 or higher (or compatible MariaDB)

### Environment Configuration
Copy `.env.example` in `backend/`:
```bash
cp backend/.env.example backend/.env
```

Verify backend settings in `backend/.env`:
```ini
NODE_ENV=development
PORT=5000
FRONTEND_ORIGIN=http://localhost:5173
CLIENT_URL=http://localhost:5173

DATABASE_HOST=localhost
DATABASE_PORT=3306
DATABASE_USER=root
DATABASE_PASSWORD=
DATABASE_NAME=formatshift_db

UPLOAD_DIR=./storage/uploads
OUTPUT_DIR=./storage/converted

MAX_FILE_SIZE=52428800
MAX_FILE_SIZE_MB=50
MAX_OUTPUT_SIZE=104857600
CONVERSION_TIMEOUT_MS=50000
FILE_RETENTION_MINUTES=60
CLEANUP_INTERVAL_MINUTES=10

RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=300
```

### Backend Installation
```bash
cd backend
npm install
```

### Frontend Installation
```bash
cd frontend
npm install
```

---

## 7. Running the Application

### 1. Initialize Database Schema
If MySQL is running, initialize the schema:
```bash
mysql -u root -p < database/schema.sql
```
*(The backend also automatically creates `formatshift_db` and verifies tables on launch).*

### 2. Start the Backend Server
```bash
cd backend
npm start
```
The server will start on `http://localhost:5000`.

### 3. Start the Frontend Application
```bash
cd frontend
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## 8. Automated Testing Suite

The repository includes a comprehensive automated test suite testing:
1. File signature detection (magic bytes) & extension spoofing prevention
2. Conversion registry validation
3. Real file conversions (Sharp images, PDFKit/pdf-lib documents, ExcelJS spreadsheets with formula injection defense, FFmpeg audio/video extraction, Archiver ZIP)
4. Full end-to-end API workflows (upload -> convert -> status check -> download -> deletion)

### Run Unit & Converter Tests
```bash
cd backend
npm test
```

### Run End-to-End Integration Tests
```bash
node backend/tests/test-e2e.js
```

---

## 9. RESTful API Specification

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Returns service health, database status, and engine readiness. |
| `GET` | `/api/conversions/supported` | Returns supported format pairs, categories, and system capabilities. |
| `POST`| `/api/conversions/upload` | Multipart file upload with binary magic-byte inspection. |
| `POST`| `/api/conversions/convert` | Starts genuine file conversion for an uploaded file key. |
| `GET` | `/api/conversions/:id/status` | Returns conversion job state by unguessable public ID. |
| `GET` | `/api/conversions/:id/download` | Downloads converted file with sanitized Content-Disposition. |
| `GET` | `/api/conversions/:id/view` | Streams file inline for secure in-browser preview. |
| `DELETE`| `/api/conversions/:id` | Purges conversion record and temporary storage immediately. |
| `GET` | `/api/history/recent` | Retrieves recent conversions scoped to anonymous session. |

---

## 10. Security & Abuse Prevention

1. **No Accounts / Zero Authentication Surface**: Eliminates credential stuffing, password leaks, token forgery, and session hijacking risks.
2. **Binary Magic-Byte Inspection**: Prevents extension spoofing (e.g. uploading an executable disguised as `.jpg`).
3. **Decompression Bomb Protection**: Sharp limits maximum image dimensions (12,000px / 40 megapixels) to prevent memory exhaustion.
4. **CSV Formula Injection Mitigation**: Prepending `'` to cells starting with `=`, `+`, `-`, `@`, `\t`, `\r` prevents arbitrary execution in spreadsheet applications.
5. **Private Isolated Storage**: Uploads and converted files are placed outside the web server's public document root.
6. **Path Traversal Defense**: All filenames and storage keys are stripped of directory traversal sequences (`..`, `/`, `\`).
7. **Rate Limiting & Quotas**: Tiered rate limiters protect the API against automated abuse.
8. **Child Process Sandboxing**: FFmpeg child processes are guarded with strict timeouts (45s) and killed safely upon expiration.

---

## 11. File Retention & Automatic Cleanup Policy

- **Retention Window**: 60 minutes by default (`FILE_RETENTION_MINUTES=60`).
- **Automated Sweep**: Runs every 10 minutes (`cleanupService.js`).
- Expired files on disk are unlinked and conversion status is updated to `expired`.
- Immediate purge on conversion cancellation or user-initiated deletion.

---

## 12. Troubleshooting & FAQ

- **Q: Does FormatShift require LibreOffice to convert DOCX to PDF?**  
  *A:* No. FormatShift uses a pure JavaScript high-fidelity rendering pipeline (`mammoth` + `PDFKit`) for DOCX to PDF conversions. If LibreOffice is installed, it is utilized as an optional high-performance engine.
- **Q: Is FFmpeg required on my system PATH?**  
  *A:* No. FormatShift bundles the FFmpeg binary directly via `@ffmpeg-installer/ffmpeg`, allowing audio and video conversions to run immediately on Windows, Linux, and macOS without manual installation.
- **Q: Does FormatShift work if MySQL is offline?**  
  *A:* Yes. The backend features a resilient in-memory storage fallback, allowing testing and development to continue uninterrupted even when MySQL is temporarily offline.

---

## 13. Production Deployment Guidance

1. Set `NODE_ENV=production` in `backend/.env`.
2. Configure `FRONTEND_ORIGIN` to your production domain (e.g., `https://formatshift.com`).
3. Set a strong password for your production MySQL instance.
4. Build the frontend: `cd frontend && npm run build`. Serve the generated `dist/` folder via Nginx or Cloudflare Pages.
5. Use a process manager like **PM2** to run the backend:
   ```bash
   pm2 start backend/src/server.js --name formatshift-api
   ```
6. Ensure adequate disk space on the server volume hosting `./storage`.
