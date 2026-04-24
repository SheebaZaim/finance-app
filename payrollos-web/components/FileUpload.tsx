'use client';

import { useState, useCallback } from 'react';
import { Upload, X, CheckCircle, FileSpreadsheet, Layers } from 'lucide-react';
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

function readSheetData(workbook: XLSX.WorkBook, sheetName: string): { data: Record<string, unknown>[]; headers: string[] } {
  const sheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(sheet, { defval: '' }) as Record<string, unknown>[];
  const headers = data.length > 0 ? Object.keys(data[0]) : [];
  return { data, headers };
}

export default function FileUpload({ onFileUpload, moduleType = 'payroll' }: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<UploadedFile | null>(null);
  const [detectedType, setDetectedType] = useState<string | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);

  // Multi-sheet state
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [workbookRef, setWorkbookRef] = useState<XLSX.WorkBook | null>(null);
  const [selectedSheet, setSelectedSheet] = useState<string>('');

  const finalize = useCallback((file: UploadedFile, type: string) => {
    setUploadedFile(file);
    setDetectedType(type);
    onFileUpload(file, type);
  }, [onFileUpload]);

  const handleSheetSelect = useCallback((sheetName: string) => {
    if (!workbookRef) return;
    setSelectedSheet(sheetName);
    const { data, headers } = readSheetData(workbookRef, sheetName);
    if (data.length === 0) { setParseError('This sheet has no data rows.'); return; }
    const type = detectFileType(headers);
    const current = uploadedFile!;
    finalize({ ...current, data, headers }, type);
    setParseError(null);
  }, [workbookRef, uploadedFile, finalize]);

  const handleFile = useCallback(async (file: File) => {
    setParseError(null);
    setSheetNames([]);
    setWorkbookRef(null);

    const validExtensions = ['.csv', '.xls', '.xlsx'];
    if (!validExtensions.some(ext => file.name.toLowerCase().endsWith(ext))) {
      setParseError('Please upload a CSV or Excel (.xls / .xlsx) file only.');
      return;
    }

    setIsUploading(true);
    try {
      if (file.name.toLowerCase().endsWith('.csv')) {
        // CSV — single sheet
        const text = await file.text();
        const lines = text.trim().split('\n').filter(l => l.trim());
        if (lines.length < 2) { setParseError('No data rows found.'); setIsUploading(false); return; }
        const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
        const data = lines.slice(1).map(line => {
          const values = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
          const row: Record<string, unknown> = {};
          headers.forEach((h, i) => { const v = values[i]; row[h] = isNaN(Number(v)) || v === '' ? v : Number(v); });
          return row;
        });
        const type = detectFileType(headers);
        const f: UploadedFile = { name: file.name, size: file.size, type: file.type, data, headers };
        finalize(f, type);
      } else {
        // Excel — may have multiple sheets
        const arrayBuffer = await file.arrayBuffer();
        const workbook = XLSX.read(arrayBuffer, { type: 'array' });
        const sheets = workbook.SheetNames;

        const baseFile: UploadedFile = { name: file.name, size: file.size, type: file.type, data: [], headers: [] };
        setUploadedFile(baseFile); // set early so sheet selector can update it

        if (sheets.length === 1) {
          // Single sheet — proceed automatically
          const { data, headers } = readSheetData(workbook, sheets[0]);
          if (data.length === 0) { setParseError('No data rows found. Check your file format.'); setIsUploading(false); return; }
          const type = detectFileType(headers);
          finalize({ ...baseFile, data, headers }, type);
        } else {
          // Multiple sheets — let user pick
          setWorkbookRef(workbook);
          setSheetNames(sheets);
          setSelectedSheet('');
          // Auto-select first sheet
          const { data, headers } = readSheetData(workbook, sheets[0]);
          const type = detectFileType(headers);
          setSelectedSheet(sheets[0]);
          if (data.length > 0) finalize({ ...baseFile, data, headers }, type);
        }
      }
    } catch {
      setParseError('Error reading file. Make sure it is a valid CSV or Excel file.');
    } finally {
      setIsUploading(false);
    }
  }, [finalize]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const clearFile = () => {
    setUploadedFile(null); setDetectedType(null); setParseError(null);
    setSheetNames([]); setWorkbookRef(null); setSelectedSheet('');
  };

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

          {/* Multi-sheet selector */}
          {sheetNames.length > 1 && (
            <div className="mt-3 pt-3" style={{ borderTop: '1px solid rgba(74,222,128,0.2)' }}>
              <div className="flex items-center gap-2 mb-2">
                <Layers className="w-3.5 h-3.5 text-green-400" />
                <span className="text-xs font-medium text-green-300">{sheetNames.length} sheets detected — select one:</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {sheetNames.map(name => (
                  <button
                    key={name}
                    onClick={() => handleSheetSelect(name)}
                    className="text-xs px-2.5 py-1 rounded-lg font-medium transition-all"
                    style={{
                      background: selectedSheet === name ? '#166534' : '#1a3a2a',
                      border: `1px solid ${selectedSheet === name ? '#22c55e' : '#2d5a3d'}`,
                      color: selectedSheet === name ? '#86efac' : '#6b9c7a',
                    }}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>
          )}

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
              <Upload className="w-8 h-8" />
            </div>
            <div>
              <p className="font-semibold text-white">Drop file or <span className="text-green-400">browse</span></p>
              <p className="text-sm text-ink-300 mt-1">Supports CSV and Excel (.xls / .xlsx) — multi-sheet supported</p>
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
