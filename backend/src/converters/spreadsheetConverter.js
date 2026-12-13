const fs = require('fs');
const ExcelJS = require('exceljs');
const csv = require('csv-parser');

// Characters that could trigger CSV formula execution in spreadsheet applications
const FORMULA_TRIGGERS = ['=', '+', '-', '@', '\t', '\r'];

/**
 * Sanitizes a cell value to prevent CSV Formula Injection (CSV Injection / Formula Injection)
 */
function sanitizeForCsv(val) {
  if (val === null || val === undefined) return '';

  let str = '';
  if (typeof val === 'object') {
    if (val.text) str = String(val.text);
    else if (val.result !== undefined) str = String(val.result);
    else str = JSON.stringify(val);
  } else {
    str = String(val);
  }

  // Prevent formula injection: if first character is a formula operator, neutralize with single quote
  if (str.length > 0 && FORMULA_TRIGGERS.includes(str[0])) {
    str = `'${str}`;
  }

  // Escape quotes and wrap in quotes if contains delimiter or newlines
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Converts CSV to Excel (XLSX) with professional header styling and auto column widths
 * Values are stored strictly as literals (plain text or numeric) without server formula execution.
 */
async function csvToXlsx(inputPath, outputPath) {
  const rows = [];

  await new Promise((resolve, reject) => {
    fs.createReadStream(inputPath)
      .pipe(csv())
      .on('data', (data) => rows.push(data))
      .on('end', resolve)
      .on('error', reject);
  });

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'FormatShift';
  workbook.created = new Date();

  const worksheet = workbook.addWorksheet('Sheet1', {
    views: [{ showGridLines: true }]
  });

  if (rows.length > 0) {
    const headers = Object.keys(rows[0]);
    worksheet.columns = headers.map((header) => ({
      header: header,
      key: header,
      width: Math.max(header.length + 4, 12)
    }));

    // Style the header row
    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4F46E5' } // Indigo brand color
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
    headerRow.height = 24;

    // Add data rows with safe type inference (never evaluate as executable formulas)
    rows.forEach((row) => {
      const parsedRow = {};
      for (const key of headers) {
        const val = row[key];
        if (val !== undefined && val !== null && !isNaN(val) && val.trim() !== '') {
          parsedRow[key] = Number(val);
        } else {
          parsedRow[key] = val;
        }
      }
      worksheet.addRow(parsedRow);
    });

    // Auto-fit column widths
    worksheet.columns.forEach((column) => {
      let maxLen = 12;
      column.eachCell({ includeEmpty: false }, (cell) => {
        const len = cell.value ? cell.value.toString().length : 0;
        if (len > maxLen) maxLen = len;
      });
      column.width = Math.min(maxLen + 3, 50);
    });
  } else {
    // Handle empty CSV file gracefully
    worksheet.addRow(['No data provided']);
  }

  await workbook.xlsx.writeFile(outputPath);
  const stats = fs.statSync(outputPath);

  return {
    outputPath,
    outputSize: stats.size
  };
}

/**
 * Converts Excel (XLSX) to CSV with Formula Injection mitigation
 */
async function xlsxToCsv(inputPath, outputPath) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(inputPath);

  const worksheet = workbook.worksheets[0];
  if (!worksheet) {
    throw new Error('Excel workbook contains no readable worksheets.');
  }

  const writeStream = fs.createWriteStream(outputPath, { encoding: 'utf8' });

  return new Promise((resolve, reject) => {
    worksheet.eachRow((row) => {
      const values = row.values.slice(1); // ExcelJS values are 1-indexed
      const escaped = values.map(sanitizeForCsv);
      writeStream.write(escaped.join(',') + '\n');
    });

    writeStream.end();
    writeStream.on('finish', () => {
      const stats = fs.statSync(outputPath);
      resolve({
        outputPath,
        outputSize: stats.size
      });
    });
    writeStream.on('error', reject);
  });
}

/**
 * Converts CSV to JSON array
 */
async function csvToJson(inputPath, outputPath) {
  const results = [];
  await new Promise((resolve, reject) => {
    fs.createReadStream(inputPath)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', resolve)
      .on('error', reject);
  });

  fs.writeFileSync(outputPath, JSON.stringify(results, null, 2), 'utf8');
  const stats = fs.statSync(outputPath);
  return {
    outputPath,
    outputSize: stats.size
  };
}

module.exports = {
  csvToXlsx,
  xlsxToCsv,
  csvToJson,
  sanitizeForCsv
};
