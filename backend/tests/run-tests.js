const fs = require('fs');
const path = require('path');
const assert = require('assert');

const {
  isConversionSupported,
  getValidTargetFormats,
  getConversionHandler,
  getSupportedMetadata
} = require('../src/services/conversionRegistry');
const { convertImage } = require('../src/converters/imageConverter');
const { txtToPdf, imageToPdf } = require('../src/converters/pdfConverter');
const { csvToXlsx, xlsxToCsv, sanitizeForCsv } = require('../src/converters/spreadsheetConverter');
const { txtToDocx, docxToPdf, pdfToDocx, pdfToTxt } = require('../src/converters/documentConverter');
const { fileToZip } = require('../src/converters/archiveConverter');
const { convertMedia } = require('../src/converters/audioConverter');
const { detectMagicBytes, validateUploadedFile } = require('../src/utils/fileValidation');
const { sanitizeFilename, validateFilenameSecurity } = require('../src/utils/filenameUtils');

const TEST_DIR = path.resolve(__dirname, 'temp_test_output');
if (!fs.existsSync(TEST_DIR)) {
  fs.mkdirSync(TEST_DIR, { recursive: true });
}

let passed = 0;
let failed = 0;

async function runTest(testName, fn) {
  try {
    process.stdout.write(`⏳ Running test: ${testName}... `);
    await fn();
    console.log(` PASSED`);
    passed++;
  } catch (err) {
    console.log(`❌ FAILED`);
    console.error(`   Error: ${err.message}`);
    failed++;
  }
}

async function startSuite() {
  console.log('\n===============================================');
  console.log('🧪 Starting FormatShift Backend Automated Tests');
  console.log('   (Anonymous, Security & Genuine Conversions)');
  console.log('===============================================\n');

  // Test 1: Registry Validation
  await runTest('Conversion Registry - Format pairs verification', async () => {
    assert.strictEqual(isConversionSupported('jpg', 'png'), true);
    assert.strictEqual(isConversionSupported('png', 'webp'), true);
    assert.strictEqual(isConversionSupported('csv', 'xlsx'), true);
    assert.strictEqual(isConversionSupported('txt', 'pdf'), true);
    assert.strictEqual(isConversionSupported('txt', 'docx'), true);
    assert.strictEqual(isConversionSupported('wav', 'mp3'), true);
    assert.strictEqual(isConversionSupported('mp4', 'mp3'), true);
    assert.strictEqual(isConversionSupported('any', 'zip'), true);

    // Unsupported check
    assert.strictEqual(isConversionSupported('exe', 'pdf'), false);
    assert.strictEqual(isConversionSupported('mp3', 'docx'), false);

    const jpgTargets = getValidTargetFormats('jpg');
    assert(jpgTargets.includes('png'));
    assert(jpgTargets.includes('webp'));
    assert(jpgTargets.includes('pdf'));
  });

  // Test 2: System Capabilities
  await runTest('System capabilities report', async () => {
    const meta = await getSupportedMetadata();
    assert(meta.categories.length >= 6);
    assert.strictEqual(meta.systemCapabilities.sharpInstalled, true);
    assert.strictEqual(meta.systemCapabilities.pdfKitInstalled, true);
    assert.strictEqual(meta.systemCapabilities.excelJsInstalled, true);
    assert.strictEqual(meta.systemCapabilities.ffmpegInstalled, true);
  });

  // Test 3: Filename Security & Sanitization
  await runTest('Security: Filename traversal & character sanitization', async () => {
    assert.strictEqual(validateFilenameSecurity('../../../etc/passwd.jpg').valid, false);
    assert.strictEqual(validateFilenameSecurity('test/file.png').valid, false);
    assert.strictEqual(validateFilenameSecurity('no_extension').valid, false);

    const sanitized = sanitizeFilename('../../bad:filename*test?.png');
    assert(!sanitized.includes('..'));
    assert(!sanitized.includes(':'));
    assert(!sanitized.includes('*'));
    assert(sanitized.endsWith('.png'));
  });

  // Test 4: File Signature (Magic Bytes) Detection & Spoofing Protection
  await runTest('Security: Magic bytes verification & spoofing prevention', async () => {
    // Valid PNG signature
    const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    assert.strictEqual(detectMagicBytes(pngHeader), 'png');

    // Valid JPEG signature
    const jpgHeader = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
    assert.strictEqual(detectMagicBytes(jpgHeader), 'jpg');

    // Valid PDF signature
    const pdfHeader = Buffer.from('%PDF-1.4');
    assert.strictEqual(detectMagicBytes(pdfHeader), 'pdf');

    // Spoofed file: text file pretending to be .jpg
    const spoofPath = path.join(TEST_DIR, 'fake.jpg');
    fs.writeFileSync(spoofPath, 'This is an ordinary text file disguised as jpg', 'utf8');
    const result = validateUploadedFile(spoofPath, 'fake.jpg');
    assert.strictEqual(result.valid, false);
    assert.strictEqual(result.code, 'SIGNATURE_MISMATCH');
  });

  // Test 5: Image Conversion via Sharp (PNG to WebP & JPG with transparency flattening)
  await runTest('Image Conversion: PNG -> WebP & JPG with transparency flattening (Sharp)', async () => {
    const sharp = require('sharp');
    const samplePng = path.join(TEST_DIR, 'transparent_sample.png');
    const outputWebp = path.join(TEST_DIR, 'output.webp');
    const outputJpg = path.join(TEST_DIR, 'output.jpg');

    // Create a 100x100 PNG with alpha channel (transparent)
    await sharp({
      create: {
        width: 100,
        height: 100,
        channels: 4,
        background: { r: 255, g: 100, b: 50, alpha: 0.5 }
      }
    })
      .png()
      .toFile(samplePng);

    assert(fs.existsSync(samplePng));

    // Convert to WebP
    const resWebp = await convertImage(samplePng, outputWebp, 'png', 'webp');
    assert(fs.existsSync(outputWebp));
    assert(resWebp.outputSize > 0);

    // Convert to JPG (verify transparency handled via background flattening without crashing)
    const resJpg = await convertImage(samplePng, outputJpg, 'png', 'jpg');
    assert(fs.existsSync(outputJpg));
    assert(resJpg.outputSize > 0);
  });

  // Test 6: Image to PDF
  await runTest('Document Conversion: Image (PNG) -> PDF', async () => {
    const samplePng = path.join(TEST_DIR, 'transparent_sample.png');
    const outputPdf = path.join(TEST_DIR, 'image_converted.pdf');

    const res = await imageToPdf(samplePng, outputPdf, 'png');
    assert(fs.existsSync(outputPdf));
    assert(res.outputSize > 100);

    const buf = fs.readFileSync(outputPdf);
    assert.strictEqual(buf.slice(0, 4).toString(), '%PDF');
  });

  // Test 7: Text to PDF (PDFKit)
  await runTest('Document Conversion: TXT -> PDF (PDFKit)', async () => {
    const sampleTxt = path.join(TEST_DIR, 'sample.txt');
    const outputPdf = path.join(TEST_DIR, 'output.pdf');

    fs.writeFileSync(sampleTxt, 'Hello FormatShift!\nThis is an automated test document.\nEnjoy fast, anonymous file conversions.', 'utf8');

    const res = await txtToPdf(sampleTxt, outputPdf);
    assert(fs.existsSync(outputPdf));
    assert(res.outputSize > 100);

    const buf = fs.readFileSync(outputPdf);
    assert.strictEqual(buf.slice(0, 4).toString(), '%PDF');
  });

  // Test 8: Text to DOCX (docx)
  await runTest('Document Conversion: TXT -> DOCX (docx)', async () => {
    const sampleTxt = path.join(TEST_DIR, 'sample.txt');
    const outputDocx = path.join(TEST_DIR, 'output.docx');

    const res = await txtToDocx(sampleTxt, outputDocx);
    assert(fs.existsSync(outputDocx));
    assert(res.outputSize > 500);

    // Verify zip header magic bytes (PK..)
    const buf = fs.readFileSync(outputDocx);
    assert.strictEqual(buf[0], 0x50);
    assert.strictEqual(buf[1], 0x4b);
  });

  // Test 9: DOCX to PDF (Mammoth + PDFKit)
  await runTest('Document Conversion: DOCX -> PDF (Mammoth + PDFKit)', async () => {
    const sampleDocx = path.join(TEST_DIR, 'output.docx');
    const outputPdf = path.join(TEST_DIR, 'docx_converted.pdf');

    const res = await docxToPdf(sampleDocx, outputPdf, TEST_DIR);
    assert(fs.existsSync(outputPdf));
    assert(res.outputSize > 100);

    const buf = fs.readFileSync(outputPdf);
    assert.strictEqual(buf.slice(0, 4).toString(), '%PDF');
  });

  // Test 10: PDF to Plain Text & DOCX
  await runTest('Document Conversion: PDF -> TXT & PDF -> DOCX', async () => {
    const samplePdf = path.join(TEST_DIR, 'output.pdf');
    const outputTxt = path.join(TEST_DIR, 'extracted.txt');
    const outputDocx = path.join(TEST_DIR, 'from_pdf.docx');

    const resTxt = await pdfToTxt(samplePdf, outputTxt);
    assert(fs.existsSync(outputTxt));
    const txtContent = fs.readFileSync(outputTxt, 'utf8');
    assert(txtContent.includes('FormatShift'));

    const resDocx = await pdfToDocx(samplePdf, outputDocx);
    assert(fs.existsSync(outputDocx));
    assert(resDocx.outputSize > 500);
  });

  // Test 11: Spreadsheet CSV to XLSX & Formula Injection Protection
  await runTest('Spreadsheet Conversion: CSV -> XLSX & Formula Injection Mitigation', async () => {
    const sampleCsv = path.join(TEST_DIR, 'sample.csv');
    const outputXlsx = path.join(TEST_DIR, 'output.xlsx');
    // Content with formula injection payload
    const csvContent = 'ID,Name,FormulaTest\n1,Alice,=cmd|/c calc!A0\n2,Bob,+10+20\n3,Charlie,@SUM(1,2)\n';

    fs.writeFileSync(sampleCsv, csvContent, 'utf8');

    const res = await csvToXlsx(sampleCsv, outputXlsx);
    assert(fs.existsSync(outputXlsx));
    assert(res.outputSize > 500);

    // Verify reverse conversion XLSX -> CSV and verify formula neutralization
    const reverseCsv = path.join(TEST_DIR, 'reverse.csv');
    await xlsxToCsv(outputXlsx, reverseCsv);
    assert(fs.existsSync(reverseCsv));
    const reversedContent = fs.readFileSync(reverseCsv, 'utf8');

    // Formula injection verification: formula trigger chars must be prepended with quote
    assert(reversedContent.includes("'=cmd") || !reversedContent.includes("=cmd|"));
    assert(sanitizeForCsv('=SUM(A1:A10)').startsWith("'="));
  });

  // Test 12: Audio Conversion (WAV to MP3 using bundled FFmpeg)
  await runTest('Audio Conversion: WAV -> MP3 (FFmpeg)', async () => {
    const sampleWav = path.join(TEST_DIR, 'test_tone.wav');
    const outputMp3 = path.join(TEST_DIR, 'test_audio.mp3');

    // Generate a minimal valid 1-second silence PCM WAV buffer
    const sampleRate = 8000;
    const numSamples = sampleRate; // 1 second
    const dataSize = numSamples * 2;
    const buffer = Buffer.alloc(44 + dataSize);

    // RIFF header
    buffer.write('RIFF', 0);
    buffer.writeUInt32LE(36 + dataSize, 4);
    buffer.write('WAVE', 8);
    // fmt chunk
    buffer.write('fmt ', 12);
    buffer.writeUInt32LE(16, 16); // subchunk1 size
    buffer.writeUInt16LE(1, 20); // PCM
    buffer.writeUInt16LE(1, 22); // mono
    buffer.writeUInt32LE(sampleRate, 24);
    buffer.writeUInt32LE(sampleRate * 2, 28); // byte rate
    buffer.writeUInt16LE(2, 32); // block align
    buffer.writeUInt16LE(16, 34); // bits per sample
    // data chunk
    buffer.write('data', 36);
    buffer.writeUInt32LE(dataSize, 40);

    fs.writeFileSync(sampleWav, buffer);
    assert(fs.existsSync(sampleWav));

    const res = await convertMedia(sampleWav, outputMp3, 'mp3');
    assert(fs.existsSync(outputMp3));
    assert(res.outputSize > 0);
  });

  // Test 13: Archive Compression (File -> ZIP)
  await runTest('Archive Conversion: File -> ZIP (Archiver)', async () => {
    const sampleFile = path.join(TEST_DIR, 'sample.txt');
    const outputZip = path.join(TEST_DIR, 'archive.zip');

    const res = await fileToZip(sampleFile, outputZip, 'sample.txt');
    assert(fs.existsSync(outputZip));
    assert(res.outputSize > 50);

    // Verify ZIP header (PK..)
    const buf = fs.readFileSync(outputZip);
    assert.strictEqual(buf[0], 0x50);
    assert.strictEqual(buf[1], 0x4b);
  });

  // Clean up temporary test files
  try {
    fs.rmSync(TEST_DIR, { recursive: true, force: true });
  } catch (e) {}

  console.log('\n===============================================');
  console.log(`🏁 Test Results: ${passed} Passed, ${failed} Failed`);
  console.log('===============================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

startSuite();
