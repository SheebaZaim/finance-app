'use client';

import { useState, useCallback } from 'react';
import { Upload, X, CheckCircle, FileSpreadsheet, File } from 'lucide-react';
import * as XLSX from 'xlsx';
import { UploadedFile } from '@/types';

interface FileUploadProps {
  onFileUpload: (file: UploadedFile, type: string) => void;
  moduleType?: string;
}

function detectFileType(headers: string[]): string {
  const h = headers.map(x => x.toLowerCase());
  if (h.some(x => ['emp_id','employee_id','employee id','emp id'].includes(x)) && h.some(x => ['hours_worked','hours worked','hours','hrs'].includes(x))) return 'timesheet';
  if (h.some(x => ['emp_id','employee_id','employee id'].includes(x)) && h.some(x => ['basic_salary','basic salary','basic','gross_salary','gross salary'].includes(x))) return 'payroll';
  if (h.some(x => ['invoice_no','invoice no','invoice_number'].includes(x)) && h.some(x => ['vendor','supplier'].includes(x))) return 'ap';
  if (h.some(x => ['invoice_no','invoice no','invoice_number'].includes(x)) && h.some(x => ['client','customer'].includes(x))) return 'ar';
  if (h.some(x => ['bank_amount','bank amount','bank_balance'].includes(x)) && h.some(x => ['book_amount','book amount','ledger_amount'].includes(x))) return 'reconciliation';
  return 'unknown';
}

export default function FileUpload({ onFileUpload, moduleType = 'payroll' }: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<UploadedFile | null>(null);
  const [detectedType, setDetectedType] = useState<string | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);

  const parseCsvExcel = async (file: File): Promise<{ data: Record<string, unknown>[]; headers: string[] }> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          let result: { data: Record<string, unknown>[]; headers: string[] };
          if (file.name.toLowerCase().endsWith('.csv')) {
            const text = e.target?.result as string;
            const lines = text.trim().split('\n').filter(l => l.trim());
            if (lines.length < 2) { resolve({ data: [], headers: [] }); return; }
            const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
            const data = lines.slice(1).map(line => {
              const values = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
              const row: Record<string, unknown> = {};
              headers.forEach((h, i) => { const v = values[i]; row[h] = isNaN(Number(v)) || v === '' ? v : Number(v); });
              return row;
            });
            result = { data, headers };
          } else {
            const workbook = XLSX.read(e.target?.result, { type: 'array' });
            const sheet = workbook.Sheets[workbook.SheetNames[0]];
            const data = XLSX.utils.sheet_to_json(sheet, { defval: '' }) as Record<string, unknown>[];
            const headers = data.length > 0 ? Object.keys(data[0]) : [];
            result = { data, headers };
          }
          resolve(result);
        } catch (err) { reject(err); }
      };
      reader.onerror = reject;
      if (file.name.toLowerCase().endsWith('.csv')) reader.readAsText(file);
      else reader.readAsArrayBuffer(file);
    });
  };

  const handleFile = useCallback(async (file: File) => {
    setParseError(null);

    const validExtensions = ['.csv', '.xls', '.xlsx'];
    if (!validExtensions.some(ext => file.name.toLowerCase().endsWith(ext))) {
      setParseError('Please upload a CSV or Excel (.xls / .xlsx) file only.');
      return;
    }

    setIsUploading(true);
    try {
      const parsed = await parseCsvExcel(file);
      if (parsed.data.length === 0) {
        setParseError('No data rows found. Check your file format.');
        setIsUploading(false);
        return;
      }

      const type = detectFileType(parsed.headers);
      const finalFile: UploadedFile = { name: file.name, size: file.size, type: file.type, data: parsed.data, headers: parsed.headers };

      setUploadedFile(finalFile);
      setDetectedType(type);
      onFileUpload(finalFile, type);
    } catch {
      setParseError('Error reading file. Make sure it is a valid CSV or Excel file.');
    } finally {
      setIsUploading(false);
    }
  }, [onFileUpload]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const clearFile = () => { setUploadedFile(null); setDetectedType(null); setParseError(null); };

  if (uploadedFile) {
    return (
      <div>
        <div className="bg-green-900/20 border border-green-700 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-green-600 rounded-full p-2"><CheckCircle className="w-5 h-5 text-white" /></div>
              <div>
                <p className="font-semibold text-white">{uploadedFile.name}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs bg-green-800 text-green-200 px-2 py-0.5 rounded-full">
                    {detectedType ? detectedType.toUpperCase() : 'UPLOADED'}
                  </span>
                  <span className="text-xs text-ink-300">{uploadedFile.data.length} rows · {uploadedFile.headers.length} columns</span>
                </div>
              </div>
            </div>
            <button onClick={clearFile} className="p-1 hover:bg-ink-700 rounded-full"><X className="w-5 h-5 text-ink-300" /></button>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {uploadedFile.headers.slice(0, 12).map((h, i) => (
              <span key={i} className="text-xs bg-ink-700 text-ink-200 px-2 py-0.5 rounded border border-ink-600 truncate max-w-[120px]">{h}</span>
            ))}
            {uploadedFile.headers.length > 12 && <span className="text-xs text-ink-400 px-1">+{uploadedFile.headers.length - 12}</span>}
          </div>
        </div>
        {parseError && <div className="mt-2 p-2 bg-red-900/40 border border-red-700 rounded text-xs text-red-300">{parseError}</div>}
      </div>
    );
  }

  return (
    <div>
      <div
        className={`border-2 border-dashed rounded-xl p-8 text-center transition-all ${isDragging ? 'border-green-400 bg-green-900/20' : 'border-ink-500 hover:border-ink-300 hover:bg-ink-800/50'}`}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        <input type="file" accept=".csv,.xls,.xlsx" onChange={handleFileInput} className="hidden" id="file-upload" />
        {isUploading ? (
          <div className="flex flex-col items-center gap-3">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-green-400"></div>
            <p className="text-green-300">Reading file...</p>
          </div>
        ) : (
          <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center gap-3">
            <div className="bg-ink-700 rounded-full p-4">
              {uploadedFile ? <FileSpreadsheet className="w-8 h-8" /> : <Upload className="w-8 h-8" />}
            </div>
            <div>
              <p className="font-semibold text-white">Drop file or <span className="text-green-400">browse</span></p>
              <p className="text-sm text-ink-300 mt-1">Supports CSV and Excel (.xls / .xlsx)</p>
            </div>
            <div className="flex gap-2 mt-1">
              <span className="text-[10px] bg-ink-700 px-2 py-1 rounded text-ink-300 border border-ink-600">.csv</span>
              <span className="text-[10px] bg-ink-700 px-2 py-1 rounded text-ink-300 border border-ink-600">.xls</span>
              <span className="text-[10px] bg-ink-700 px-2 py-1 rounded text-ink-300 border border-ink-600">.xlsx</span>
            </div>
          </label>
        )}
      </div>
      {parseError && <div className="mt-2 p-2 bg-red-900/40 border border-red-700 rounded text-xs text-red-300">{parseError}</div>}
    </div>
  );
}
