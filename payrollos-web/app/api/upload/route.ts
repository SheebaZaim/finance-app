import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import * as XLSX from 'xlsx';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

// Smart column matching
const COLUMN_ALIASES: Record<string, string[]> = {
  emp_id: ['emp_id', 'employee_id', 'employee id', 'emp id', 'employee_code'],
  name: ['name', 'employee_name', 'employee name', 'full_name', 'full name'],
  department: ['department', 'dept', 'division', 'section', 'unit', 'team'],
  hours_worked: ['hours_worked', 'hours worked', 'hours', 'hrs', 'work_hours'],
  hourly_rate: ['hourly_rate', 'hourly rate', 'rate_per_hour', 'hourly', 'hra'],
  date: ['date', 'work_date', 'work date', 'day'],
  basic_salary: ['basic_salary', 'basic salary', 'basic_pay', 'base_salary'],
  house_rent: ['house_rent', 'house rent', 'rent_allowance'],
  medical: ['medical', 'medical_allowance', 'medical allowance', 'med_allowance'],
  conveyance: ['conveyance', 'transport', 'travel', 'commute'],
  overtime_pay: ['overtime_pay', 'overtime pay', 'ot_pay', 'ot pay'],
  gross_salary: ['gross_salary', 'gross salary', 'gross_pay', 'total_earnings'],
  net_salary: ['net_salary', 'net salary', 'net_pay', 'take_home'],
  cl_taken: ['cl_taken', 'cl taken', 'casual_leave', 'casual leave'],
  ml_taken: ['ml_taken', 'ml taken', 'medical_leave', 'medical leave'],
  matl_taken: ['matl_taken', 'matl taken', 'maternity_leave', 'maternity leave'],
  annual_taken: ['annual_taken', 'annual taken', 'annual_leave', 'annual leave'],
  loan_deduction: ['loan_deduction', 'loan deduction', 'loan_repayment'],
  other_deduction: ['other_deduction', 'other deduction', 'other_ded'],
  invoice_no: ['invoice_no', 'invoice no', 'invoice_number', 'invoice number', 'inv_no'],
  vendor: ['vendor', 'supplier', 'vendor_name', 'supplier_name'],
  client: ['client', 'customer', 'client_name', 'customer_name'],
  amount: ['amount', 'amount_pkr', 'total', 'invoice_amount'],
  due_date: ['due_date', 'due date', 'due', 'payment_due'],
  issue_date: ['issue_date', 'issue date', 'date_issued', 'invoice_date'],
  bank_amount: ['bank_amount', 'bank amount', 'bank_balance', 'bank balance'],
  book_amount: ['book_amount', 'book amount', 'book_balance', 'book balance', 'ledger_amount'],
  description: ['description', 'particulars', 'narration', 'details', 'remarks'],
};

function autoMatchColumns(headers: string[]): Record<string, string> {
  const mapping: Record<string, string> = {};
  const usedStandardNames = new Set<string>();

  for (const header of headers) {
    const headerLower = header.toLowerCase().trim().replace(/[\s_]+/g, '_');
    for (const [standardName, aliases] of Object.entries(COLUMN_ALIASES)) {
      if (usedStandardNames.has(standardName)) continue;
      if (aliases.some(alias => headerLower === alias || headerLower.includes(alias))) {
        mapping[header] = standardName;
        usedStandardNames.add(standardName);
        break;
      }
    }
  }
  return mapping;
}

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const formData = await req.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const ext = file.name.split('.').pop()?.toLowerCase();

    let headers: string[] = [];
    let data: Record<string, unknown>[] = [];

    if (ext === 'csv') {
      const text = buffer.toString('utf-8');
      const lines = text.trim().split('\n').filter(l => l.trim());
      if (lines.length < 2) {
        return NextResponse.json({ headers: ['note'], data: [{ note: 'File is empty' }], mapping: {} });
      }
      headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
      data = lines.slice(1).map(line => {
        const values = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
        const row: Record<string, unknown> = {};
        headers.forEach((h, i) => {
          const val = values[i];
          row[h] = isNaN(Number(val)) || val === '' ? val : Number(val);
        });
        return row;
      });
    } else if (ext === 'xls' || ext === 'xlsx') {
      const workbook = XLSX.read(buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      data = XLSX.utils.sheet_to_json(worksheet, { defval: '' }) as Record<string, unknown>[];
      headers = data.length > 0 ? Object.keys(data[0]) : [];

      if (data.length === 0) {
        // Try all sheets
        const allData: Record<string, unknown>[] = [];
        const allHeaders = new Set<string>();
        for (const sn of workbook.SheetNames) {
          const ws = workbook.Sheets[sn];
          const d = XLSX.utils.sheet_to_json(ws, { defval: '' }) as Record<string, unknown>[];
          d.forEach(row => {
            Object.keys(row).forEach(k => allHeaders.add(k));
            allData.push(row);
          });
        }
        data = allData;
        headers = Array.from(allHeaders);
      }
    } else if (ext === 'pdf') {
      // For PDF: extract text and try to parse as table
      // Save to temp file and use pdf-parse
      const tmpPath = path.join(os.tmpdir(), `upload_${Date.now()}.pdf`);
      fs.writeFileSync(tmpPath, buffer);

      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const pdfParseModule: any = await import('pdf-parse');
        const pdfParse = pdfParseModule.default ?? pdfParseModule;
        const pdfData = await pdfParse(buffer);
        const text = pdfData.text;

        // Try to parse tabular data from PDF text
        const lines = text.split(/\r?\n/).filter((l: any) => l.trim().length > 0);
        if (lines.length >= 2) {
          // Try to detect columns by splitting on tabs or multiple spaces
          const firstLineCols = lines[0].trim().split(/\t+|\s{3,}/).map((c: any) => c.trim()).filter((c: any) => c.length > 0);
          if (firstLineCols.length >= 2) {
            headers = firstLineCols.map((c: any, i: any) => `col_${i + 1}`);
            for (let i = 0; i < lines.length; i++) {
              const cols = lines[i].trim().split(/\t+|\s{3,}/).map((c: any) => c.trim()).filter((c: any) => c.length > 0);
              if (cols.length >= 2) {
                const row: Record<string, unknown> = {};
                cols.forEach((col: any, idx: any) => {
                  row[headers[idx] || `col_${idx + 1}`] = isNaN(Number(col)) ? col : Number(col);
                });
                data.push(row);
              }
            }
          } else {
            // Just store each line as a row
            headers = ['line'];
            lines.forEach((l: any) => data.push({ line: l }));
          }
        } else {
          headers = ['text'];
          data = [{ text: text.substring(0, 1000) }];
        }
      } catch (pdfErr) {
        console.error('PDF parse error:', pdfErr);
        headers = ['raw_text'];
        data = [{ raw_text: 'Could not parse PDF. Please convert to CSV or Excel first.' }];
      } finally {
        try { fs.unlinkSync(tmpPath); } catch {}
      }
    } else if (ext === 'doc' || ext === 'docx') {
      // For Word docs: extract text
      headers = ['document_text'];
      data = [{ document_text: `Word document: ${file.name} (${(file.size / 1024).toFixed(1)} KB). Please convert to CSV or Excel for full processing.` }];
    } else {
      headers = ['filename', 'size', 'type'];
      data = [{ filename: file.name, size: file.size, type: file.type }];
    }

    if (data.length === 0) {
      headers = ['note'];
      data = [{ note: 'No data rows found' }];
    }

    // Auto-match columns
    const mapping = autoMatchColumns(headers);

    // Apply mapping
    const mappedData = data.map(row => {
      const newRow: Record<string, unknown> = {};
      headers.forEach(h => {
        const key = mapping[h] || h;
        if (mapping[h]) newRow[mapping[h]] = row[h];
        else newRow[h] = row[h];
      });
      return newRow;
    });

    const mappedHeaders = [...new Set(Object.values(mapping).concat(headers.filter(h => !mapping[h])))];

    return NextResponse.json({
      headers: mappedHeaders,
      data: mappedData,
      originalHeaders: headers,
      mapping,
      fileName: file.name,
      fileSize: file.size,
      rowCount: data.length,
    });
  } catch (error: unknown) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Upload failed' },
      { status: 500 }
    );
  }
}
