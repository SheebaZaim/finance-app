'use client';

import { useState, useCallback } from 'react';
import { Upload, Layers, Play, CheckCircle, AlertTriangle, Loader2, X, ChevronDown, ChevronUp } from 'lucide-react';
import * as XLSX from 'xlsx';

type ModuleType = 'payroll' | 'timesheet' | 'ap' | 'ar' | 'reconciliation' | 'unknown';

interface SheetInfo {
  name: string;
  data: Record<string, unknown>[];
  headers: string[];
  detectedType: ModuleType;
  assignedType: ModuleType;
  status: 'idle' | 'processing' | 'done' | 'error';
  result?: Record<string, unknown>;
  error?: string;
}

const MODULE_ENDPOINTS: Record<ModuleType, string> = {
  payroll: '/api/process-payroll',
  timesheet: '/api/process-timesheets',
  ap: '/api/process-ap',
  ar: '/api/process-ar',
  reconciliation: '/api/process-reconciliation',
  unknown: '',
};

const MODULE_LABELS: Record<ModuleType, string> = {
  payroll: 'Payroll',
  timesheet: 'Timesheet',
  ap: 'Accounts Payable',
  ar: 'Accounts Receivable',
  reconciliation: 'Reconciliation',
  unknown: 'Unknown — Select Type',
};

const MODULE_COLORS: Record<ModuleType, string> = {
  payroll: '#10b981',
  timesheet: '#3b82f6',
  ap: '#f97316',
  ar: '#8b5cf6',
  reconciliation: '#14b8a6',
  unknown: '#6b7280',
};

function detectType(headers: string[]): ModuleType {
  const h = headers.map(x => String(x).toLowerCase());
  if (h.some(x => ['emp_id','employee_id','employee id','emp id'].includes(x)) && h.some(x => ['hours_worked','hours worked','hours','hrs'].includes(x))) return 'timesheet';
  if (h.some(x => ['emp_id','employee_id','employee id'].includes(x)) && h.some(x => ['basic_salary','basic salary','basic','gross_salary'].includes(x))) return 'payroll';
  if (h.some(x => ['invoice_no','invoice no','invoice_number'].includes(x)) && h.some(x => ['vendor','supplier'].includes(x))) return 'ap';
  if (h.some(x => ['invoice_no','invoice no','invoice_number'].includes(x)) && h.some(x => ['client','customer'].includes(x))) return 'ar';
  if (h.some(x => ['bank_amount','bank amount'].includes(x)) && h.some(x => ['book_amount','book amount','ledger_amount'].includes(x))) return 'reconciliation';
  return 'unknown';
}

function SheetCard({ sheet, onTypeChange, onProcess, expanded, onToggle }: {
  sheet: SheetInfo;
  onTypeChange: (type: ModuleType) => void;
  onProcess: () => void;
  expanded: boolean;
  onToggle: () => void;
}) {
  const color = MODULE_COLORS[sheet.assignedType];
  const isDone = sheet.status === 'done';
  const isError = sheet.status === 'error';
  const isProcessing = sheet.status === 'processing';

  return (
    <div className="rounded-xl overflow-hidden" style={{ border: `1px solid ${isDone ? '#166534' : isError ? '#991b1b' : '#1a4b8a'}`, background: isDone ? '#0d2b1a' : isError ? '#1a0a0a' : '#0f2b4c' }}>
      {/* Header */}
      <div className="flex items-center gap-3 p-4">
        <div className="rounded-lg p-2 text-white" style={{ background: color }}>
          <Layers className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-white text-sm truncate">{sheet.name}</p>
          <p className="text-xs" style={{ color: '#7593c3' }}>{sheet.data.length} rows · {sheet.headers.length} columns</p>
        </div>

        {/* Type selector */}
        <select
          value={sheet.assignedType}
          onChange={e => onTypeChange(e.target.value as ModuleType)}
          disabled={isProcessing || isDone}
          className="text-xs rounded-lg px-2 py-1.5 font-medium"
          style={{ background: '#153d70', border: `1px solid ${color}`, color: '#ffffff', outline: 'none' }}
        >
          {(Object.keys(MODULE_LABELS) as ModuleType[]).map(t => (
            <option key={t} value={t}>{MODULE_LABELS[t]}</option>
          ))}
        </select>

        {/* Process button */}
        {sheet.assignedType !== 'unknown' && !isDone && (
          <button
            onClick={onProcess}
            disabled={isProcessing}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white transition-all disabled:opacity-50"
            style={{ background: color, border: 'none' }}
          >
            {isProcessing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            {isProcessing ? 'Processing...' : 'Process'}
          </button>
        )}

        {isDone && <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />}
        {isError && <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />}

        <button onClick={onToggle} className="p-1 hover:bg-ink-700 rounded transition-colors">
          {expanded ? <ChevronUp className="w-4 h-4 text-ink-300" /> : <ChevronDown className="w-4 h-4 text-ink-300" />}
        </button>
      </div>

      {/* Error */}
      {isError && sheet.error && (
        <div className="px-4 pb-3 text-xs text-red-300">{sheet.error}</div>
      )}

      {/* Expanded — show columns + result summary */}
      {expanded && (
        <div className="px-4 pb-4 pt-0" style={{ borderTop: '1px solid #1a4b8a' }}>
          {/* Column preview */}
          <div className="flex flex-wrap gap-1 mt-3 mb-3">
            {sheet.headers.slice(0, 10).map((h, i) => (
              <span key={i} className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: '#153d70', color: '#a3b7d7', border: '1px solid #1a4b8a' }}>{h}</span>
            ))}
            {sheet.headers.length > 10 && <span className="text-[10px] text-ink-400">+{sheet.headers.length - 10} more</span>}
          </div>

          {/* Result summary */}
          {isDone && sheet.result && (
            <div className="rounded-lg p-3" style={{ background: '#061324', border: '1px solid #166534' }}>
              <p className="text-xs font-semibold text-green-400 mb-2">Processing Complete</p>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(sheet.result)
                  .filter(([k, v]) => !Array.isArray(v) && typeof v !== 'object' && k !== 'generatedAt')
                  .slice(0, 6)
                  .map(([k, v]) => (
                    <div key={k}>
                      <p className="text-[10px]" style={{ color: '#7593c3' }}>{k}</p>
                      <p className="text-xs font-medium text-white">{String(v)}</p>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Data preview table */}
          {!isDone && sheet.data.length > 0 && (
            <div className="overflow-x-auto rounded-lg" style={{ border: '1px solid #1a4b8a', maxHeight: 160 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
                <thead>
                  <tr style={{ background: '#153d70' }}>
                    {sheet.headers.slice(0, 6).map(h => (
                      <th key={h} style={{ padding: '4px 8px', textAlign: 'left', color: '#a3b7d7', whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sheet.data.slice(0, 3).map((row, i) => (
                    <tr key={i} style={{ borderTop: '1px solid #1a4b8a' }}>
                      {sheet.headers.slice(0, 6).map(h => (
                        <td key={h} style={{ padding: '4px 8px', color: 'white', whiteSpace: 'nowrap', maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis' }}>{String(row[h] ?? '')}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function WorkbookProcessor() {
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState('');
  const [sheets, setSheets] = useState<SheetInfo[]>([]);
  const [expandedSheets, setExpandedSheets] = useState<Set<string>>(new Set());
  const [isProcessingAll, setIsProcessingAll] = useState(false);

  const loadFile = useCallback((file: File) => {
    if (!file.name.toLowerCase().match(/\.(xlsx?|csv)$/)) return;
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (e) => {
      const workbook = XLSX.read(e.target?.result, { type: 'array' });
      const loaded: SheetInfo[] = workbook.SheetNames.map(name => {
        const sheetData = XLSX.utils.sheet_to_json(workbook.Sheets[name], { defval: '' }) as Record<string, unknown>[];
        const headers = sheetData.length > 0 ? Object.keys(sheetData[0]) : [];
        const detectedType = detectType(headers);
        return { name, data: sheetData, headers, detectedType, assignedType: detectedType, status: 'idle' };
      });
      setSheets(loaded);
      setExpandedSheets(new Set(loaded.map(s => s.name)));
    };
    reader.readAsArrayBuffer(file);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) loadFile(file);
  }, [loadFile]);

  const handleInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadFile(file);
  }, [loadFile]);

  const processSheet = useCallback(async (sheetName: string) => {
    const sheet = sheets.find(s => s.name === sheetName);
    if (!sheet || sheet.assignedType === 'unknown') return;

    setSheets(prev => prev.map(s => s.name === sheetName ? { ...s, status: 'processing' } : s));

    try {
      const endpoint = MODULE_ENDPOINTS[sheet.assignedType];
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: sheet.data }),
      });
      if (!res.ok) throw new Error((await res.json()).error || 'Failed');
      const result = await res.json();
      setSheets(prev => prev.map(s => s.name === sheetName ? { ...s, status: 'done', result } : s));
    } catch (err) {
      setSheets(prev => prev.map(s => s.name === sheetName ? { ...s, status: 'error', error: err instanceof Error ? err.message : 'Failed' } : s));
    }
  }, [sheets]);

  const processAll = useCallback(async () => {
    setIsProcessingAll(true);
    for (const sheet of sheets) {
      if (sheet.assignedType !== 'unknown' && sheet.status === 'idle') {
        await processSheet(sheet.name);
      }
    }
    setIsProcessingAll(false);
  }, [sheets, processSheet]);

  const toggleExpanded = (name: string) => {
    setExpandedSheets(prev => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name); else next.add(name);
      return next;
    });
  };

  const updateType = (sheetName: string, type: ModuleType) => {
    setSheets(prev => prev.map(s => s.name === sheetName ? { ...s, assignedType: type } : s));
  };

  const pendingCount = sheets.filter(s => s.assignedType !== 'unknown' && s.status === 'idle').length;
  const doneCount = sheets.filter(s => s.status === 'done').length;

  if (sheets.length === 0) {
    return (
      <div
        className={`border-2 border-dashed rounded-xl p-8 text-center transition-all ${isDragging ? 'border-blue-400 bg-blue-900/10' : 'border-ink-500 hover:border-ink-300'}`}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        <input type="file" accept=".csv,.xls,.xlsx" onChange={handleInput} className="hidden" id="workbook-upload" />
        <label htmlFor="workbook-upload" className="cursor-pointer flex flex-col items-center gap-3">
          <div className="rounded-full p-4" style={{ background: '#153d70' }}>
            <Layers className="w-8 h-8 text-blue-400" />
          </div>
          <div>
            <p className="font-semibold text-white">Drop your Excel workbook here</p>
            <p className="text-sm mt-1" style={{ color: '#7593c3' }}>All sheets detected automatically — process each for its module</p>
          </div>
          <div className="flex gap-2 mt-1">
            <span className="text-[10px] bg-ink-700 px-2 py-1 rounded text-ink-300 border border-ink-600">.xlsx</span>
            <span className="text-[10px] bg-ink-700 px-2 py-1 rounded text-ink-300 border border-ink-600">.xls</span>
            <span className="text-[10px] bg-ink-700 px-2 py-1 rounded text-ink-300 border border-ink-600">.csv</span>
          </div>
        </label>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Workbook header */}
      <div className="flex items-center justify-between rounded-xl px-4 py-3" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
        <div className="flex items-center gap-3">
          <Layers className="w-5 h-5 text-blue-400" />
          <div>
            <p className="text-sm font-semibold text-white">{fileName}</p>
            <p className="text-xs" style={{ color: '#7593c3' }}>{sheets.length} sheets · {doneCount} processed</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {pendingCount > 0 && (
            <button
              onClick={processAll}
              disabled={isProcessingAll}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white transition-all disabled:opacity-50"
              style={{ background: 'linear-gradient(135deg, #1a4b8a, #476faf)', border: '1px solid #476faf' }}
            >
              {isProcessingAll ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
              Process All ({pendingCount})
            </button>
          )}
          <button onClick={() => { setSheets([]); setFileName(''); }} className="p-1.5 hover:bg-ink-700 rounded transition-colors">
            <X className="w-4 h-4 text-ink-300" />
          </button>
        </div>
      </div>

      {/* Sheet cards */}
      {sheets.map(sheet => (
        <SheetCard
          key={sheet.name}
          sheet={sheet}
          onTypeChange={type => updateType(sheet.name, type)}
          onProcess={() => processSheet(sheet.name)}
          expanded={expandedSheets.has(sheet.name)}
          onToggle={() => toggleExpanded(sheet.name)}
        />
      ))}
    </div>
  );
}
