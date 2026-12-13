const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { txtToDocx } = require('../src/converters/documentConverter');

const SAMPLES_DIR = path.resolve(__dirname, 'sample_files');
if (!fs.existsSync(SAMPLES_DIR)) {
  fs.mkdirSync(SAMPLES_DIR, { recursive: true });
}

async function createSamples() {
  // 1. Text sample
  const txtPath = path.join(SAMPLES_DIR, 'sample_notes.txt');
  fs.writeFileSync(
    txtPath,
    'Convertify Universal File Converter\n\n' +
      'Convertify supports seamless conversion between:\n' +
      '- Images (JPG, PNG, WebP, AVIF, TIFF, GIF, SVG)\n' +
      '- Documents (PDF, DOCX, TXT)\n' +
      '- Spreadsheets (CSV, XLSX, JSON)\n' +
      '- Audio & Video (MP4, MP3, WAV, OGG)\n' +
      '- Archives (ZIP creation & extraction)\n\n' +
      'All files are processed securely with automatic retention cleanup.\n',
    'utf8'
  );

  // 2. CSV sample
  const csvPath = path.join(SAMPLES_DIR, 'sample_sales.csv');
  fs.writeFileSync(
    csvPath,
    'TransactionID,CustomerName,Product,Quantity,PriceUSD,Status\n' +
      'TX-1001,Sarah Connor,Pro Subscription,1,49.99,Completed\n' +
      'TX-1002,John Doe,File Converter Suite,2,29.99,Completed\n' +
      'TX-1003,Jane Smith,API Enterprise License,1,199.00,Pending\n' +
      'TX-1004,Alex Johnson,Storage Add-on,5,9.99,Completed\n',
    'utf8'
  );

  // 3. PNG sample (sharp)
  const pngPath = path.join(SAMPLES_DIR, 'sample_graphic.png');
  await sharp({
    create: {
      width: 400,
      height: 300,
      channels: 4,
      background: { r: 79, g: 70, b: 229, alpha: 1 } // Indigo brand color
    }
  })
    .png()
    .toFile(pngPath);

  // 4. DOCX sample
  const docxPath = path.join(SAMPLES_DIR, 'sample_report.docx');
  await txtToDocx(txtPath, docxPath);

  console.log(' Sample test files created successfully in tests/sample_files/');
}

createSamples();

