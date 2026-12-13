const fs = require('fs');
const path = require('path');
const { Document, Packer, Paragraph, TextRun } = require('docx');
const { execFile } = require('child_process');
const mammoth = require('mammoth');
const PDFDocument = require('pdfkit');
const { PDFParse } = require('pdf-parse');

let libreOfficeAvailable = null;

/**
 * Checks if LibreOffice (soffice) is available in system PATH or standard directories
 */
async function checkLibreOfficeAvailability() {
  if (libreOfficeAvailable !== null) return libreOfficeAvailable;
  return new Promise((resolve) => {
    execFile('soffice', ['--version'], (error) => {
      libreOfficeAvailable = !error;
      resolve(libreOfficeAvailable);
    });
  });
}

/**
 * Converts DOCX to PDF using native Microsoft Word automation (Highest Fidelity)
 */
async function convertWithWord(inputPath, outputPath) {
  const scriptPath = path.resolve(__dirname, 'convert_doc.ps1');
  if (!fs.existsSync(scriptPath)) {
    throw new Error('Word conversion script not found.');
  }

  return new Promise((resolve, reject) => {
    const args = [
      '-NoProfile',
      '-ExecutionPolicy',
      'Bypass',
      '-File',
      scriptPath,
      '-InputPath',
      path.resolve(inputPath),
      '-OutputPath',
      path.resolve(outputPath)
    ];

    execFile('powershell', args, { timeout: 45000 }, (error, stdout, stderr) => {
      if (error) {
        return reject(new Error(`Word conversion error: ${stderr || stdout || error.message}`));
      }

      if (fs.existsSync(outputPath)) {
        const stats = fs.statSync(outputPath);
        if (stats.size > 0) {
          return resolve({
            outputPath,
            outputSize: stats.size
          });
        }
      }
      reject(new Error('Word conversion did not produce a valid output file.'));
    });
  });
}

/**
 * Converts PPTX to PDF using native Microsoft PowerPoint automation
 */
async function convertWithPowerPoint(inputPath, outputPath) {
  const scriptPath = path.resolve(__dirname, 'convert_ppt.ps1');
  if (!fs.existsSync(scriptPath)) {
    throw new Error('PowerPoint conversion script not found.');
  }

  return new Promise((resolve, reject) => {
    const args = [
      '-NoProfile',
      '-ExecutionPolicy',
      'Bypass',
      '-File',
      scriptPath,
      '-InputPath',
      path.resolve(inputPath),
      '-OutputPath',
      path.resolve(outputPath)
    ];

    execFile('powershell', args, { timeout: 45000 }, (error, stdout, stderr) => {
      if (error) {
        return reject(new Error(`PowerPoint conversion error: ${stderr || stdout || error.message}`));
      }

      if (fs.existsSync(outputPath)) {
        const stats = fs.statSync(outputPath);
        if (stats.size > 0) {
          return resolve({
            outputPath,
            outputSize: stats.size
          });
        }
      }
      reject(new Error('PowerPoint conversion did not produce a valid output file.'));
    });
  });
}

/**
 * Converts Plain Text (TXT) to Microsoft Word Document (.docx)
 */
async function txtToDocx(inputPath, outputPath) {
  const content = fs.readFileSync(inputPath, 'utf8');
  const lines = content.split(/\r?\n/);

  const paragraphs = lines.map(
    (line) =>
      new Paragraph({
        children: [
          new TextRun({
            text: line,
            size: 24, // 12pt
            font: 'Calibri'
          })
        ],
        spacing: { after: 120 }
      })
  );

  const doc = new Document({
    sections: [
      {
        properties: {},
        children: paragraphs.length > 0 ? paragraphs : [new Paragraph('')]
      }
    ]
  });

  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(outputPath, buffer);

  const stats = fs.statSync(outputPath);
  return {
    outputPath,
    outputSize: stats.size
  };
}

/**
 * Sanitizes and normalizes text for safe rendering in PDFKit without font encoding corruption
 */
function sanitizeTextForPdf(rawText) {
  if (!rawText) return '';

  return rawText
    // Replace tabs with 4 spaces to prevent byte-shifting and character corruption
    .replace(/\t+/g, '    ')
    // Replace non-breaking spaces with standard space
    .replace(/[\u00A0\u202F\u2007]/g, ' ')
    // Replace non-breaking hyphens with standard hyphen
    .replace(/[\u2010\u2011\u2012\u2013\u2014\u2015\u2212]/g, '-')
    // Replace smart single quotes
    .replace(/[\u2018\u2019\u201A\u201B\u2032]/g, "'")
    // Replace smart double quotes
    .replace(/[\u201C\u201D\u201E\u201F\u2033]/g, '"')
    // Replace bullets
    .replace(/[\u2022\u25CF\u25AA\u25BA]/g, '•')
    // Strip zero-width spaces and BOM
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    // Strip non-printable ASCII control characters except newline
    .replace(/[\x00-\x09\x0B-\x1F\x7F]/g, '');
}

/**
 * Pure JavaScript converter for DOCX -> PDF using mammoth and PDFKit
 * - NO fake watermarks or injected headers (preserves document originality)
 * - Thorough Unicode sanitization to eliminate font glyph corruption
 */
async function docxToPdfWithMammoth(inputPath, outputPath) {
  const result = await mammoth.convertToHtml({ path: inputPath });
  const html = result.value || '';

  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        margin: 45,
        size: 'A4',
        info: {
          Title: 'Converted Document',
          Author: 'FormatShift'
        }
      });

      const writeStream = fs.createWriteStream(outputPath);
      doc.pipe(writeStream);

      // Clean HTML tags into formatted structure
      const formatted = html
        .replace(/<h1[^>]*>(.*?)<\/h1>/gi, '\n##H1##$1\n')
        .replace(/<h2[^>]*>(.*?)<\/h2>/gi, '\n##H2##$1\n')
        .replace(/<h3[^>]*>(.*?)<\/h3>/gi, '\n##H3##$1\n')
        .replace(/<li[^>]*>(.*?)<\/li>/gi, '• $1\n')
        .replace(/<p[^>]*>(.*?)<\/p>/gi, '$1\n\n')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&nbsp;/g, ' ');

      const lines = formatted.split('\n');

      for (let rawLine of lines) {
        const line = sanitizeTextForPdf(rawLine.trim());
        if (!line) {
          doc.moveDown(0.25);
          continue;
        }

        if (line.startsWith('##H1##')) {
          doc.fontSize(16).fillColor('#0f172a').font('Helvetica-Bold').text(line.replace('##H1##', ''));
          doc.moveDown(0.35);
        } else if (line.startsWith('##H2##')) {
          doc.fontSize(13).fillColor('#1e293b').font('Helvetica-Bold').text(line.replace('##H2##', ''));
          doc.moveDown(0.25);
        } else if (line.startsWith('##H3##')) {
          doc.fontSize(11).fillColor('#334155').font('Helvetica-Bold').text(line.replace('##H3##', ''));
          doc.moveDown(0.2);
        } else if (line.startsWith('• ')) {
          doc.fontSize(10).fillColor('#1e293b').font('Helvetica').text(line, { indent: 12, lineGap: 1.5 });
          doc.moveDown(0.15);
        } else {
          doc.fontSize(10).fillColor('#1e293b').font('Helvetica').text(line, {
            align: 'left',
            lineGap: 2.5
          });
          doc.moveDown(0.25);
        }
      }

      doc.end();

      writeStream.on('finish', () => {
        const stats = fs.statSync(outputPath);
        resolve({
          outputPath,
          outputSize: stats.size
        });
      });

      writeStream.on('error', reject);
    } catch (err) {
      reject(err);
    }
  });
}

/**
 * Converts DOCX to PDF:
 * 1. Uses native Microsoft Word if available on Windows host (100% exact fidelity)
 * 2. Uses LibreOffice if available
 * 3. Falls back to pure JS mammoth engine with Unicode sanitization
 */
async function docxToPdf(inputPath, outputPath, tempDir) {
  // 1. Try Microsoft Word (highest fidelity on Windows)
  if (process.platform === 'win32') {
    try {
      return await convertWithWord(inputPath, outputPath);
    } catch (wordErr) {
      console.warn('[Document Converter] Word engine notice:', wordErr.message);
    }
  }

  // 2. Try LibreOffice
  const isAvailable = await checkLibreOfficeAvailability();
  if (isAvailable) {
    try {
      return await officeToPdf(inputPath, outputPath, tempDir);
    } catch (libreErr) {
      console.warn('[Document Converter] LibreOffice failed:', libreErr.message);
    }
  }

  // 3. Pure JS conversion with clean Unicode handling
  return docxToPdfWithMammoth(inputPath, outputPath);
}

/**
 * Converts Office Document (PPTX) to PDF
 */
async function officeToPdf(inputPath, outputPath, targetDir) {
  // 1. Try PowerPoint on Windows
  if (process.platform === 'win32') {
    try {
      return await convertWithPowerPoint(inputPath, outputPath);
    } catch (pptErr) {
      console.warn('[Document Converter] PowerPoint engine notice:', pptErr.message);
    }
  }

  // 2. Try LibreOffice
  const isAvailable = await checkLibreOfficeAvailability();
  if (!isAvailable) {
    throw new Error(
      'Presentation conversions (PPTX to PDF) require Microsoft PowerPoint or LibreOffice on the server.'
    );
  }

  return new Promise((resolve, reject) => {
    const args = ['--headless', '--convert-to', 'pdf', inputPath, '--outdir', targetDir];
    execFile('soffice', args, { timeout: 35000 }, (error, stdout, stderr) => {
      if (error) {
        return reject(new Error(`Document conversion failed: ${stderr || error.message}`));
      }

      const originalBasename = path.basename(inputPath, path.extname(inputPath));
      const generatedPath = path.join(targetDir, `${originalBasename}.pdf`);

      if (fs.existsSync(generatedPath)) {
        if (generatedPath !== outputPath) {
          fs.renameSync(generatedPath, outputPath);
        }
        const stats = fs.statSync(outputPath);
        resolve({
          outputPath,
          outputSize: stats.size
        });
      } else {
        reject(new Error('LibreOffice finished but output PDF was not found.'));
      }
    });
  });
}

/**
 * Converts PDF to DOCX using pdf-parse text extraction and docx generator
 */
async function pdfToDocx(inputPath, outputPath) {
  const dataBuffer = fs.readFileSync(inputPath);
  const parser = new PDFParse({ data: dataBuffer });
  await parser.load();
  const parsed = await parser.getText();
  const rawText = parsed.text || '';

  const lines = rawText.split(/\r?\n/).filter((l) => !l.startsWith('-- ') && !l.endsWith(' --'));

  const paragraphs = lines.map(
    (line) =>
      new Paragraph({
        children: [
          new TextRun({
            text: line,
            size: 22, // 11pt
            font: 'Calibri'
          })
        ],
        spacing: { after: 100 }
      })
  );

  const doc = new Document({
    sections: [
      {
        properties: {},
        children: paragraphs.length > 0 ? paragraphs : [new Paragraph('Empty PDF document')]
      }
    ]
  });

  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(outputPath, buffer);

  const stats = fs.statSync(outputPath);
  return {
    outputPath,
    outputSize: stats.size
  };
}

/**
 * Converts PDF to Plain Text (TXT)
 */
async function pdfToTxt(inputPath, outputPath) {
  const dataBuffer = fs.readFileSync(inputPath);
  const parser = new PDFParse({ data: dataBuffer });
  await parser.load();
  const parsed = await parser.getText();
  const rawText = parsed.text || '';

  const cleaned = rawText
    .split(/\r?\n/)
    .filter((l) => !l.startsWith('-- ') && !l.endsWith(' --'))
    .join('\n');

  fs.writeFileSync(outputPath, cleaned, 'utf8');

  const stats = fs.statSync(outputPath);
  return {
    outputPath,
    outputSize: stats.size
  };
}

module.exports = {
  txtToDocx,
  docxToPdf,
  officeToPdf,
  pdfToDocx,
  pdfToTxt,
  convertWithWord,
  convertWithPowerPoint,
  checkLibreOfficeAvailability,
  sanitizeTextForPdf
};
