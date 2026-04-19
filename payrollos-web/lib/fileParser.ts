import * as XLSX from 'xlsx';
import { UploadedFile } from '@/types';

export const COLUMN_ALIASES: Record<string, string[]> = {
  emp_id: ['emp_id', 'employee_id', 'employee id', 'emp id', 'employee_code', 'emp_code'],
  name: ['name', 'employee_name', 'employee name', 'full_name', 'full name', 'worker_name'],
  department: ['department', 'dept', 'division', 'section', 'unit', 'team'],
  designation: ['designation', 'title', 'position', 'role', 'job_title', 'job title'],
  hours_worked: ['hours_worked', 'hours worked', 'hours', 'hrs', 'work_hours', 'daily_hours'],
  hourly_rate: ['hourly_rate', 'hourly rate', 'rate_per_hour', 'hourly', 'hra'],
  date: ['date', 'work_date', 'work date', 'day', 'attendance_date'],
  basic_salary: ['basic_salary', 'basic salary', 'basic_pay', 'base_salary', 'base salary', 'basic_pay_amount'],
  house_rent: ['house_rent', 'house rent', 'rent_allowance'],
  medical: ['medical', 'medical_allowance', 'medical allowance', 'med_allowance', 'health'],
  conveyance: ['conveyance', 'transport', 'travel', 'commute', 'conveyance_allowance'],
  overtime_pay: ['overtime_pay', 'overtime pay', 'ot_pay', 'ot pay', 'overtime_amount'],
  gross_salary: ['gross_salary', 'gross salary', 'gross_pay', 'total_earnings', 'total earnings'],
  net_salary: ['net_salary', 'net salary', 'net_pay', 'take_home', 'take home', 'in_hand'],
  cl_taken: ['cl_taken', 'cl taken', 'casual_leave', 'casual leave'],
  ml_taken: ['ml_taken', 'ml taken', 'medical_leave', 'medical leave', 'sick_leave'],
  matl_taken: ['matl_taken', 'matl taken', 'maternity_leave', 'maternity leave', 'maternity'],
  annual_taken: ['annual_taken', 'annual taken', 'annual_leave', 'annual leave'],
  loan_deduction: ['loan_deduction', 'loan deduction', 'loan_repayment', 'loan repayment', 'monthly_loan'],
  other_deduction: ['other_deduction', 'other deduction', 'other_ded', 'misc_deduction'],
  invoice_no: ['invoice_no', 'invoice no', 'invoice_number', 'invoice number', 'inv_no', 'bill_no'],
  vendor: ['vendor', 'supplier', 'vendor_name', 'supplier_name', 'company'],
  client: ['client', 'customer', 'client_name', 'customer_name', 'account'],
  amount: ['amount', 'amount_pkr', 'total', 'invoice_amount', 'bill_amount', 'value'],
  due_date: ['due_date', 'due date', 'due', 'payment_due', 'expiry_date'],
  issue_date: ['issue_date', 'issue date', 'date_issued', 'invoice_date', 'bill_date', 'created_date'],
  bank_amount: ['bank_amount', 'bank amount', 'bank_balance', 'bank balance', 'statement_amount'],
  book_amount: ['book_amount', 'book amount', 'book_balance', 'book balance', 'ledger_amount', 'ledger amount'],
  description: ['description', 'particulars', 'narration', 'details', 'remarks', 'note'],
};

export function parseCSV(text: string): { data: Record<string, unknown>[]; headers: string[] } {
  const lines = text.trim().split('\n');
  if (lines.length === 0) return { data: [], headers: [] };

  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
  const data = lines.slice(1).map(line => {
    const values = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
    const row: Record<string, unknown> = {};
    headers.forEach((h, i) => {
      const val = values[i];
      row[h] = isNaN(Number(val)) || val === '' ? val : Number(val);
    });
    return row;
  });

  return { data, headers };
}

export function parseExcel(buffer: ArrayBuffer): { data: Record<string, unknown>[]; headers: string[] } {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  const jsonData = XLSX.utils.sheet_to_json(firstSheet, { defval: '' }) as Record<string, unknown>[];
  const headers = jsonData.length > 0 ? Object.keys(jsonData[0]) : [];
  return { data: jsonData, headers };
}

export function parsePDFText(text: string): { data: Record<string, unknown>[]; headers: string[] } {
  // Extract lines of text from PDF
  const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
  if (lines.length < 2) return { data: [{ text: text.substring(0, 500) }], headers: ['text'] };

  // Try to detect tabular data — look for lines that have consistent column patterns
  const dataRows: Record<string, unknown>[] = [];
  const allHeaders = new Set<string>();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    // Split by multiple spaces or tabs (table column separator)
    const cols = line.split(/\t+|\s{2,}/).map(c => c.trim()).filter(c => c.length > 0);
    if (cols.length >= 2) {
      const row: Record<string, unknown> = {};
      cols.forEach((col, idx) => {
        const header = `column_${idx + 1}`;
        allHeaders.add(header);
        row[header] = isNaN(Number(col)) ? col : Number(col);
      });
      dataRows.push(row);
    } else {
      dataRows.push({ content: line });
      allHeaders.add('content');
    }
  }

  const headers = Array.from(allHeaders);
  return { data: dataRows, headers };
}

export async function parseFile(file: File): Promise<UploadedFile> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        let result: { data: Record<string, unknown>[]; headers: string[] };

        if (file.name.toLowerCase().endsWith('.csv')) {
          result = parseCSV(e.target?.result as string);
        } else if (file.name.toLowerCase().endsWith('.pdf')) {
          result = parsePDFText(e.target?.result as string);
        } else if (file.name.toLowerCase().endsWith('.xls') || file.name.toLowerCase().endsWith('.xlsx')) {
          result = parseExcel(e.target?.result as ArrayBuffer);
        } else {
          // For images or other files, just extract basic info
          result = {
            data: [{ filename: file.name, size: file.size, type: file.type }],
            headers: ['filename', 'size', 'type'],
          };
        }

        if (result.data.length === 0) {
          result = {
            data: [{ filename: file.name, size: file.size, note: 'Could not extract tabular data' }],
            headers: ['filename', 'size', 'note'],
          };
        }

        resolve({
          name: file.name,
          size: file.size,
          type: file.type,
          data: result.data,
          headers: result.headers,
        });
      } catch (err) {
        console.error('Parse error:', err);
        resolve({
          name: file.name,
          size: file.size,
          type: file.type,
          data: [{ filename: file.name, size: file.size, note: 'File parsed but no structured data found' }],
          headers: ['filename', 'size', 'note'],
        });
      }
    };

    reader.onerror = () => {
      resolve({
        name: file.name,
        size: file.size,
        type: file.type,
        data: [{ filename: file.name, size: file.size, note: 'Could not read file' }],
        headers: ['filename', 'size', 'note'],
      });
    };

    if (file.name.toLowerCase().endsWith('.csv')) {
      reader.readAsText(file);
    } else if (file.name.toLowerCase().endsWith('.pdf')) {
      reader.readAsText(file);
    } else {
      reader.readAsArrayBuffer(file);
    }
  });
}

export function detectFileType(data: UploadedFile): string | null {
  const headers = data.headers.map(h => h.toLowerCase());

  if (headers.includes('emp_id') || headers.includes('employee_id') || headers.includes('employee id')) {
    if (headers.includes('hours_worked') || headers.includes('hours') || headers.includes('hours worked')) {
      return 'timesheet';
    }
    if (headers.includes('basic_salary') || headers.includes('salary') || headers.includes('gross_pay')) {
      return 'payroll';
    }
  }

  if (headers.includes('invoice_no') || headers.includes('invoice_number') || headers.includes('invoice no')) {
    if (headers.includes('vendor') || headers.includes('supplier')) {
      return 'ap';
    }
    if (headers.includes('client') || headers.includes('customer')) {
      return 'ar';
    }
  }

  if (headers.includes('bank_balance') || headers.includes('book_balance') || headers.includes('variance')) {
    return 'reconciliation';
  }

  return 'unknown';
}

export function formatPKR(amount: number): string {
  return `PKR ${amount.toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function getPKTDate(): string {
  return new Date().toLocaleString('en-PK', { timeZone: 'Asia/Karachi' });
}

export function generateId(): string {
  return `pay_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
