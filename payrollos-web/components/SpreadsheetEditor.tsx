'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { Plus, Trash2, Download, Upload, Save, PlusCircle, MinusCircle, FileSpreadsheet, ArrowRightLeft } from 'lucide-react';
import * as XLSX from 'xlsx';
import { UploadedFile } from '@/types';

interface SpreadsheetEditorProps {
  onProcess: (file: UploadedFile) => void;
  moduleType: string;
}

// Default salary sheet template
const DEFAULT_SALARY_COLUMNS = [
  { key: 'emp_id', label: 'Emp ID', type: 'text' },
  { key: 'name', label: 'Name', type: 'text' },
  { key: 'department', label: 'Department', type: 'select', options: ['Engineering', 'HR', 'Finance', 'Marketing', 'Sales', 'Operations', 'IT'] },
  { key: 'basic_salary', label: 'Basic Salary', type: 'number' },
  { key: 'house_rent', label: 'House Rent', type: 'number' },
  { key: 'medical', label: 'Medical Allowance', type: 'number' },
  { key: 'conveyance', label: 'Conveyance', type: 'number' },
  { key: 'other_allowance', label: 'Other Allowance', type: 'number' },
  { key: 'overtime_pay', label: 'Overtime Pay', type: 'number' },
  { key: 'cl_taken', label: 'CL Taken', type: 'number' },
  { key: 'ml_taken', label: 'ML Taken', type: 'number' },
  { key: 'matl_taken', label: 'Maternity Leave', type: 'number' },
  { key: 'annual_taken', label: 'Annual Leave', type: 'number' },
  { key: 'loan_deduction', label: 'Loan Deduction', type: 'number' },
  { key: 'other_deduction', label: 'Other Deduction', type: 'number' },
];

const DEFAULT_TIMESHEET_COLUMNS = [
  { key: 'emp_id', label: 'Emp ID', type: 'text' },
  { key: 'name', label: 'Name', type: 'text' },
  { key: 'department', label: 'Department', type: 'select', options: ['Engineering', 'HR', 'Finance', 'Marketing', 'Sales', 'Operations'] },
  { key: 'date', label: 'Date', type: 'date' },
  { key: 'hours_worked', label: 'Hours Worked', type: 'number' },
  { key: 'hourly_rate', label: 'Hourly Rate', type: 'number' },
];

const DEFAULT_AP_COLUMNS = [
  { key: 'invoice_no', label: 'Invoice No', type: 'text' },
  { key: 'vendor', label: 'Vendor', type: 'text' },
  { key: 'category', label: 'Category', type: 'text' },
  { key: 'amount', label: 'Amount', type: 'number' },
  { key: 'issue_date', label: 'Issue Date', type: 'date' },
  { key: 'due_date', label: 'Due Date', type: 'date' },
  { key: 'po_number', label: 'PO Number', type: 'text' },
];

const DEFAULT_AR_COLUMNS = [
  { key: 'invoice_no', label: 'Invoice No', type: 'text' },
  { key: 'client', label: 'Client', type: 'text' },
  { key: 'amount', label: 'Amount', type: 'number' },
  { key: 'amount_received', label: 'Amount Received', type: 'number' },
  { key: 'issue_date', label: 'Issue Date', type: 'date' },
  { key: 'due_date', label: 'Due Date', type: 'date' },
];

const DEFAULT_RECON_COLUMNS = [
  { key: 'description', label: 'Description', type: 'text' },
  { key: 'bank_amount', label: 'Bank Amount', type: 'number' },
  { key: 'book_amount', label: 'Book/Ledger Amount', type: 'number' },
];

function getTemplateForModule(type: string) {
  switch (type) {
    case 'timesheet': return DEFAULT_TIMESHEET_COLUMNS;
    case 'payroll': return DEFAULT_SALARY_COLUMNS;
    case 'ap': return DEFAULT_AP_COLUMNS;
    case 'ar': return DEFAULT_AR_COLUMNS;
    case 'reconciliation': return DEFAULT_RECON_COLUMNS;
    default: return DEFAULT_SALARY_COLUMNS;
  }
}

export default function SpreadsheetEditor({ onProcess, moduleType }: SpreadsheetEditorProps) {
  const [columns, setColumns] = useState(getTemplateForModule(moduleType));
  const [rows, setRows] = useState<Record<string, any>[]>([{}]);
  const [editingCell, setEditingCell] = useState<{ row: number; col: string } | null>(null);
  const [editValue, setEditValue] = useState('');
  const [showGoogleImport, setShowGoogleImport] = useState(false);
  const [googleUrl, setGoogleUrl] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addRow = () => setRows(prev => [...prev, {}]);
  const removeRow = (idx: number) => setRows(prev => prev.filter((_, i) => i !== idx));
  const duplicateRow = (idx: number) => {
    setRows(prev => {
      const copy = [...prev];
      copy.splice(idx, 0, { ...prev[idx] });
      return copy;
    });
  };

  const addColumn = () => {
    const key = prompt('Column name (e.g., bonus):');
    if (key) {
      setColumns(prev => [...prev, { key: key.toLowerCase().replace(/\s+/g, '_'), label: key, type: 'text' }]);
    }
  };

  const removeColumn = (colKey: string) => {
    if (columns.length <= 2) return;
    setColumns(prev => prev.filter(c => c.key !== colKey));
  };

  const updateCell = (rowIdx: number, colKey: string, value: string) => {
    setRows(prev => {
      const copy = [...prev];
      copy[rowIdx] = { ...copy[rowIdx], [colKey]: value };
      return copy;
    });
  };

  const fillDown = (colKey: string, fromRow: number) => {
    const value = rows[fromRow]?.[colKey];
    if (value === undefined) return;
    setRows(prev => prev.map((r, i) => i > fromRow ? { ...r, [colKey]: value } : r));
  };

  const exportToExcel = () => {
    const data = rows.map(r => {
      const obj: Record<string, any> = {};
      columns.forEach(c => { obj[c.label] = r[c.key] || ''; });
      return obj;
    });
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Data');
    XLSX.writeFile(wb, `${moduleType}_sheet.xlsx`);
  };

  const importFromExcel = async (file: File) => {
    setIsImporting(true);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(e.target?.result, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(ws) as Record<string, any>[];

        if (data.length > 0) {
          const headers = Object.keys(data[0]);
          // Try to match Excel headers to our column keys
          const newCols = headers.map(h => ({ key: h.toLowerCase().replace(/\s+/g, '_'), label: h, type: 'text' }));
          setColumns(newCols);

          const newRows = data.map(row => {
            const mapped: Record<string, any> = {};
            newCols.forEach(c => { mapped[c.key] = row[c.label] || ''; });
            return mapped;
          });
          setRows(newRows);
        }
      } catch (err) { console.error('Import error:', err); }
      setIsImporting(false);
    };
    reader.readAsArrayBuffer(file);
  };

  const importFromGoogleSheets = async () => {
    if (!googleUrl.trim()) return;
    setIsImporting(true);
    try {
      // Extract spreadsheet ID from URL
      const match = googleUrl.match(/\/d\/([a-zA-Z0-9_-]+)/);
      if (!match) { alert('Invalid Google Sheets URL'); setIsImporting(false); return; }
      const sheetId = match[1];

      // Fetch as CSV (published sheets or public sheets)
      const csvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv`;
      const res = await fetch(csvUrl);
      if (!res.ok) {
        alert('Could not fetch sheet. Make sure it is published to web (File → Share → Publish to web).');
        setIsImporting(false); return;
      }
      const csvText = await res.text();
      const lines = csvText.split('\n').filter(l => l.trim());
      const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
      const newCols = headers.map(h => ({ key: h.toLowerCase().replace(/\s+/g, '_'), label: h, type: 'text' }));
      setColumns(newCols);

      const newRows = lines.slice(1).map(line => {
        const values = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
        const row: Record<string, any> = {};
        headers.forEach((h, i) => { row[newCols[i]?.key || h] = isNaN(Number(values[i])) || values[i] === '' ? values[i] : Number(values[i]); });
        return row;
      });
      setRows(newRows);
    } catch (err) { alert('Failed to import from Google Sheets'); }
    setIsImporting(false);
    setShowGoogleImport(false);
  };

  const handleProcess = () => {
    // Filter out empty rows
    const validRows = rows.filter(r => Object.values(r).some(v => v !== '' && v !== undefined));
    if (validRows.length === 0) { alert('Add at least one row of data'); return; }

    const fileData: UploadedFile = {
      name: `${moduleType}_manual_sheet`,
      size: 0, type: 'text/csv',
      data: validRows,
      headers: columns.map(c => c.key),
    };
    onProcess(fileData);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
        <button onClick={addRow} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-ink-600 text-white rounded-lg hover:bg-ink-500 transition-colors">
          <Plus className="w-3.5 h-3.5" /> Add Row
        </button>
        <button onClick={addColumn} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-ink-600 text-white rounded-lg hover:bg-ink-500 transition-colors">
          <PlusCircle className="w-3.5 h-3.5" /> Add Column
        </button>
        <div className="w-px h-6 bg-ink-600" />
        <button onClick={exportToExcel} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-green-800 text-green-200 rounded-lg hover:bg-green-700 transition-colors">
          <Download className="w-3.5 h-3.5" /> Export Excel
        </button>
        <button onClick={() => fileInputRef.current?.click()} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-ink-600 text-white rounded-lg hover:bg-ink-500 transition-colors">
          <Upload className="w-3.5 h-3.5" /> Import Excel
        </button>
        <button onClick={() => setShowGoogleImport(!showGoogleImport)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-ink-600 text-white rounded-lg hover:bg-ink-500 transition-colors">
          <FileSpreadsheet className="w-3.5 h-3.5" /> Google Sheets
        </button>
        <input ref={fileInputRef} type="file" accept=".xls,.xlsx,.csv" onChange={e => e.target.files?.[0] && importFromExcel(e.target.files[0])} className="hidden" />
      </div>

      {/* Google Sheets Import */}
      {showGoogleImport && (
        <div className="p-4 rounded-xl" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
          <p className="text-sm text-white font-medium mb-2">Import from Google Sheets</p>
          <p className="text-xs text-ink-300 mb-2">Make sure the sheet is public: File → Share → Publish to web</p>
          <div className="flex gap-2">
            <input
              value={googleUrl}
              onChange={e => setGoogleUrl(e.target.value)}
              placeholder="https://docs.google.com/spreadsheets/d/..."
              className="flex-1 px-3 py-2 bg-ink-700 border border-ink-500 text-white text-sm rounded-lg focus:outline-none focus:ring-1 focus:ring-ink-400"
            />
            <button onClick={importFromGoogleSheets} disabled={isImporting} className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-500 disabled:opacity-50">
              {isImporting ? 'Importing...' : 'Import'}
            </button>
          </div>
        </div>
      )}

      {/* Spreadsheet Table */}
      <div className="overflow-x-auto rounded-xl border" style={{ borderColor: '#1a4b8a' }}>
        <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#061324' }}>
              <th className="px-3 py-2 text-center text-xs font-medium text-ink-300 border-r border-ink-700 w-12">#</th>
              {columns.map(col => (
                <th key={col.key} className="px-3 py-2 text-left text-xs font-medium text-white border-r border-ink-700 min-w-[120px]">
                  <div className="flex items-center justify-between">
                    <span>{col.label}</span>
                    {columns.length > 2 && (
                      <button onClick={() => removeColumn(col.key)} className="p-0.5 hover:bg-red-900/50 rounded transition-colors" title="Remove column">
                        <MinusCircle className="w-3 h-3 text-red-400" />
                      </button>
                    )}
                  </div>
                </th>
              ))}
              <th className="px-2 py-2 text-center w-16">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIdx) => (
              <tr key={rowIdx} className="hover:bg-ink-800/30 transition-colors">
                <td className="px-3 py-1 text-center text-xs text-ink-400 border-r border-ink-700 bg-ink-800/30">{rowIdx + 1}</td>
                {columns.map(col => (
                  <td key={`${rowIdx}-${col.key}`} className="px-1 py-0.5 border-r border-ink-700/50">
                    {editingCell?.row === rowIdx && editingCell?.col === col.key ? (
                      col.type === 'select' ? (
                        <select
                          value={editValue}
                          onChange={e => { setEditValue(e.target.value); updateCell(rowIdx, col.key, e.target.value); }}
                          onBlur={() => setEditingCell(null)}
                          onKeyDown={e => { if (e.key === 'Enter') setEditingCell(null); }}
                          className="w-full px-2 py-1.5 bg-ink-700 border border-ink-500 text-white text-sm rounded focus:outline-none"
                          autoFocus
                        >
                          <option value="">— select —</option>
                          {(col as any).options?.map((opt: any) => <option key={opt} value={opt}>{opt}</option>)}
                        </select>
                      ) : (
                        <input
                          type={col.type === 'number' ? 'number' : col.type === 'date' ? 'date' : 'text'}
                          value={editValue}
                          onChange={e => { setEditValue(e.target.value); updateCell(rowIdx, col.key, e.target.value); }}
                          onBlur={() => setEditingCell(null)}
                          onKeyDown={e => { if (e.key === 'Enter') setEditingCell(null); }}
                          className="w-full px-2 py-1.5 bg-ink-700 border border-ink-500 text-white text-sm rounded focus:outline-none"
                          autoFocus
                        />
                      )
                    ) : (
                      <div
                        className="px-2 py-1.5 text-sm text-white cursor-pointer hover:bg-ink-700/50 rounded min-h-[32px] flex items-center"
                        onClick={() => { setEditingCell({ row: rowIdx, col: col.key }); setEditValue(String(row[col.key] || '')); }}
                      >
                        {row[col.key] !== undefined && row[col.key] !== '' ? (
                          <span className={col.type === 'number' ? 'text-green-300' : ''}>
                            {col.type === 'number' && row[col.key] ? Number(row[col.key]).toLocaleString() : String(row[col.key])}
                          </span>
                        ) : (
                          <span className="text-ink-500 text-xs">click to edit</span>
                        )}
                      </div>
                    )}
                  </td>
                ))}
                <td className="px-2 py-1 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <button onClick={() => duplicateRow(rowIdx)} className="p-1 hover:bg-ink-700 rounded" title="Duplicate row">
                      <PlusCircle className="w-3.5 h-3.5 text-ink-300" />
                    </button>
                    {rows.length > 1 && (
                      <button onClick={() => removeRow(rowIdx)} className="p-1 hover:bg-red-900/50 rounded" title="Delete row">
                        <Trash2 className="w-3.5 h-3.5 text-red-400" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Row count + Process */}
      <div className="flex items-center justify-between p-3 rounded-xl" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
        <span className="text-sm text-ink-300">{rows.length} rows · {columns.length} columns</span>
        <button
          onClick={handleProcess}
          className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-ink-600 to-ink-500 text-white font-bold text-sm rounded-xl hover:from-ink-500 hover:to-ink-400 transition-all shadow-lg"
        >
          <ArrowRightLeft className="w-4 h-4" />
          Process {rows.filter(r => Object.values(r).some(v => v !== '' && v !== undefined)).length} Rows
        </button>
      </div>
    </div>
  );
}
