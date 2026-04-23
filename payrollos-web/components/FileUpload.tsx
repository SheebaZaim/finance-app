'use client';

import { useState, useCallback } from 'react';
import { Upload, FileText, X, CheckCircle, FileSpreadsheet, Image, File, Brain } from 'lucide-react';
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
  const [isPdfParsing, setIsPdfParsing] = useState(false);
  const [pdfParseResult, setPdfParseResult] = useState<any>(null);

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
          } else if (file.name.toLowerCase().endsWith('.xls') || file.name.toLowerCase().endsWith('.xlsx')) {
            const workbook = XLSX.read(e.target?.result, { type: 'array' });
            const sheet = workbook.Sheets[workbook.SheetNames[0]];
            const data = XLSX.utils.sheet_to_json(sheet, { defval: '' }) as Record<string, unknown>[];
            const headers = data.length > 0 ? Object.keys(data[0]) : [];
            result = { data, headers };
          } else {
            result = { data: [{ filename: file.name, size: file.size }], headers: ['filename', 'size'] };
          }
          resolve(result);
        } catch (err) { reject(err); }
      };
      reader.onerror = reject;
      if (file.name.toLowerCase().endsWith('.csv')) reader.readAsText(file);
      else reader.readAsArrayBuffer(file);
    });
  };

  const extractPdfText = async (file: File): Promise<string> => {
    const arrayBuffer = await file.arrayBuffer();
    const pdfjsLib = await import('pdfjs-dist');
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      fullText += content.items.map((item: any) => item.str).join(' ') + '\n';
    }
    return fullText.trim();
  };

  const parsePdfWithAI = async (file: File) => {
    setIsPdfParsing(true);
    setParseError(null);
    try {
      const text = await extractPdfText(file);

      if (!text || text.length < 20) {
        setParseError('Could not read text from this PDF. It may be a scanned image. Try Excel or CSV instead.');
        return;
      }

      const res = await fetch('/api/pdf-parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.substring(0, 8000), moduleType }),
      });

      const ai = await res.json();

      if (ai.employees && ai.employees.length > 0) {
        setPdfParseResult(ai);
        const finalFile: UploadedFile = {
          name: file.name,
          size: file.size,
          type: 'application/pdf',
          data: ai.employees,
          headers: Object.keys(ai.employees[0]),
          _pdfParsed: true,
          _pdfConfidence: ai.confidence,
        } as any;

        setUploadedFile(finalFile);
        setDetectedType(moduleType);
        onFileUpload(finalFile, moduleType);
      } else if (ai.error === 'No AI key') {
        setParseError('AI key not configured. Please ask the admin to set GROQ_API_KEY in Vercel settings.');
      } else {
        setParseError('Could not extract data from this PDF. Make sure it contains text (not a scanned image). Try Excel or CSV for best results.');
      }
    } catch (error) {
      console.error('PDF parse error:', error);
      setParseError('PDF reading failed. Try Excel or CSV instead.');
    } finally {
      setIsPdfParsing(false);
    }
  };

  const handleFile = useCallback(async (file: File) => {
    setParseError(null);
    setPdfParseResult(null);

    const validExtensions = ['.csv', '.xls', '.xlsx', '.pdf', '.doc', '.docx'];
    if (!validExtensions.some(ext => file.name.toLowerCase().endsWith(ext))) {
      setParseError('Please upload CSV, Excel, or PDF file.');
      return;
    }

    setIsUploading(true);
    try {
      // If PDF, send to AI parser
      if (file.name.toLowerCase().endsWith('.pdf')) {
        await parsePdfWithAI(file);
        setIsUploading(false);
        return;
      }

      // CSV/Excel: parse directly
      const parsed = await parseCsvExcel(file);
      if (parsed.data.length === 0) {
        setParseError('No data rows found. Check file format.');
        setIsUploading(false);
        return;
      }

      const type = detectFileType(parsed.headers);
      const finalFile: UploadedFile = { name: file.name, size: file.size, type: file.type, data: parsed.data, headers: parsed.headers };

      setUploadedFile(finalFile);
      setDetectedType(type);
      onFileUpload(finalFile, type);
    } catch (error) {
      setParseError('Error parsing file.');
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

  const clearFile = () => { setUploadedFile(null); setDetectedType(null); setParseError(null); setPdfParseResult(null); };

  const getFileIcon = () => {
    if (!uploadedFile) return <Upload className="w-8 h-8" />;
    if (uploadedFile.name.toLowerCase().endsWith('.pdf')) return <FileText className="w-8 h-8" />;
    if (uploadedFile.name.toLowerCase().endsWith('.xls') || uploadedFile.name.toLowerCase().endsWith('.xlsx')) return <FileSpreadsheet className="w-8 h-8" />;
    return <File className="w-8 h-8" />;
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
                  <span className="text-xs bg-green-800 text-green-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Brain className="w-3 h-3" />
                    {detectedType ? detectedType.toUpperCase() : 'CUSTOM'}
                  </span>
                  <span className="text-xs text-ink-300">{uploadedFile.data.length} rows · {uploadedFile.headers.length} columns</span>
                  {(uploadedFile as any)._pdfParsed && (
                    <span className="text-xs bg-amber-800 text-amber-200 px-2 py-0.5 rounded-full">
                      AI Parsed ({Math.round((uploadedFile as any)._pdfConfidence || 0) * 100}% confidence)
                    </span>
                  )}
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
      <div className={`border-2 border-dashed rounded-xl p-8 text-center transition-all ${isDragging ? 'border-green-400 bg-green-900/20' : 'border-ink-500 hover:border-ink-300 hover:bg-ink-800/50'}`}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }} onDragLeave={() => setIsDragging(false)} onDrop={handleDrop}>
        <input type="file" accept=".csv,.xls,.xlsx,.pdf" onChange={handleFileInput} className="hidden" id="file-upload" />
        {isUploading || isPdfParsing ? (
          <div className="flex flex-col items-center gap-3">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-green-400"></div>
            <p className="text-green-300">{isPdfParsing ? '🤖 AI parsing PDF...' : 'Reading file...'}</p>
            {isPdfParsing && <p className="text-xs text-ink-400">This may take a few seconds</p>}
          </div>
        ) : (
          <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center gap-3">
            <div className="bg-ink-700 rounded-full p-4">{getFileIcon()}</div>
            <div>
              <p className="font-semibold text-white">Drop file or <span className="text-green-400">browse</span></p>
              <p className="text-sm text-ink-300 mt-1">CSV, Excel, or PDF (AI-powered parsing)</p>
            </div>
            <div className="flex flex-wrap justify-center gap-2 mt-2">
              <span className="text-[10px] bg-ink-700 px-2 py-1 rounded text-ink-300 border border-ink-600">.csv</span>
              <span className="text-[10px] bg-ink-700 px-2 py-1 rounded text-ink-300 border border-ink-600">.xls</span>
              <span className="text-[10px] bg-ink-700 px-2 py-1 rounded text-ink-300 border border-ink-600">.xlsx</span>
              <span className="text-[10px] bg-amber-900/50 px-2 py-1 rounded text-amber-300 border border-amber-700 flex items-center gap-1">
                <Brain className="w-2.5 h-2.5" /> .pdf (AI)
              </span>
            </div>
          </label>
        )}
      </div>
      {parseError && <div className="mt-2 p-2 bg-red-900/40 border border-red-700 rounded text-xs text-red-300">{parseError}</div>}
    </div>
  );
}
