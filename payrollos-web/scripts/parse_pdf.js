/**
 * PayrollOS PDF Parser - Node.js Script
 * Uses the existing 'pdf-parse' package (already in node_modules)
 * Extracts text and attempts to structure salary data into JSON.
 */

const fs = require('fs');
const pdf = require('pdf-parse');

async function parsePDF(pdfPath) {
  try {
    const dataBuffer = fs.readFileSync(pdfPath);
    const data = await pdf(dataBuffer);
    const text = data.text;

    // Heuristic Parser:
    // 1. Split into lines
    // 2. Remove empty lines
    // 3. Split lines by multiple spaces (2+) to detect columns
    // 4. Align columns across rows
    // 5. Return JSON

    const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    
    // Detect headers (usually the first line that has numbers or specific keywords)
    // For now, we'll just return the raw text structured by lines to let the frontend handle it,
    // OR we can try to detect a table block.
    
    let tableData = [];
    let headers = [];

    // Look for lines with numbers (salary data)
    const dataLines = lines.filter(l => /\d/.test(l));
    
    if (dataLines.length > 0) {
      // Parse columns by splitting on whitespace sequences
      const rows = dataLines.map(line => {
        // Split by 2 or more spaces to preserve multi-word headers/names
        return line.split(/\s{2,}/).map(cell => cell.trim());
      });

      // Assume first row is header if it doesn't start with a number
      if (rows.length > 0 && !/^\d/.test(rows[0][0])) {
        headers = rows[0];
        tableData = rows.slice(1);
      } else {
        // Generate generic headers
        const maxCols = Math.max(...rows.map(r => r.length));
        headers = Array.from({length: maxCols}, (_, i) => `col_${i+1}`);
        tableData = rows;
      }

      // Map to objects
      const result = tableData.map(row => {
        const obj = {};
        headers.forEach((h, i) => {
          let val = row[i] || "";
          // Clean numbers: remove commas
          if (/^[\d,]+$/.test(val.replace(/[^0-9,]/g, ''))) {
            val = parseFloat(val.replace(/,/g, ''));
          }
          obj[h] = val;
        });
        return obj;
      });

      // Filter out rows that look like totals or footers
      const cleanData = result.filter(r => {
        const keys = Object.keys(r);
        return keys.length > 2 && !keys.some(k => k.toLowerCase().includes('total') || k.toLowerCase().includes('grand'));
      });

      return {
        employees: cleanData,
        headers: headers,
        totalRows: cleanData.length,
        rawText: text.substring(0, 500) // For debugging
      };
    } else {
      return { error: "No data found", rawText: text.substring(0, 500) };
    }

  } catch (e) {
    return { error: e.message };
  }
}

// Run
const pdfPath = process.argv[2];
if (pdfPath) {
  parsePDF(pdfPath).then(res => console.log(JSON.stringify(res)));
}
