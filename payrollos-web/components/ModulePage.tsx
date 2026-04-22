'use client';

import { useState } from 'react';
import { Loader2, XCircle, Settings } from 'lucide-react';
import FileUpload from '@/components/FileUpload';
import ColumnCustomizer from '@/components/ColumnCustomizer';
import ReportDisplay from '@/components/ReportDisplay';
import DataTable from '@/components/DataTable';
import { UploadedFile } from '@/types';

interface ModulePageProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  moduleType: 'timesheet' | 'payroll' | 'ap' | 'ar' | 'reconciliation';
  apiEndpoint: string;
}

export default function ModulePage({ title, description, icon, moduleType, apiEndpoint }: ModulePageProps) {
  const [file, setFile] = useState<UploadedFile | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showColumns, setShowColumns] = useState(false);
  const [columns, setColumns] = useState<string[]>([]);

  const handleFileUpload = (uploaded: UploadedFile) => {
    setFile(uploaded);
    setColumns(uploaded.headers);
    setResult(null);
    setError(null);
  };

  const handleProcess = async () => {
    if (!file) return;
    setIsProcessing(true);
    setError(null);

    try {
      // Apply column mapping if customized
      let processedData = file.data;
      if (columns.length > 0 && columns !== file.headers) {
        processedData = file.data.map(row => {
          const newRow: Record<string, unknown> = {};
          columns.forEach(col => {
            const match = file.headers.find(h => h.toLowerCase().replace(/[_\s]/g, '') === col.toLowerCase().replace(/[_\s]/g, ''));
            if (match) newRow[col] = row[match]; else newRow[col] = '';
          });
          return newRow;
        });
      }

      const res = await fetch(apiEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: processedData }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Processing failed');
      }

      const data = await res.json();
      setResult(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Processing failed');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-5 animate-fadeIn">
      {/* Header with Settings button */}
      <div className="flex items-center gap-4 rounded-xl p-5" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
        <div className="rounded-lg p-2" style={{ background: '#1a4b8a' }}>{icon}</div>
        <div className="flex-1">
          <h1 className="text-xl md:text-2xl font-bold text-white">{title}</h1>
          <p className="text-sm" style={{ color: '#a3b7d7' }}>{description}</p>
        </div>
        {/* Settings button — always visible when file is loaded */}
        {file && (
          <button onClick={() => setShowColumns(!showColumns)} className="p-2 rounded-lg border transition-all hover:scale-110"
            style={{ background: showColumns ? '#1a4b8a' : '#153d70', borderColor: '#1a4b8a', color: '#ffffff' }} title="Customize Columns">
            <Settings className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Column Customizer */}
      {showColumns && file && columns.length > 0 && <ColumnCustomizer columns={columns} onChange={setColumns} />}

      {/* Upload + Process Button */}
      <div className="rounded-xl border p-5" style={{ background: '#0f2b4c', borderColor: '#1a4b8a' }}>
        <h3 className="text-sm font-semibold text-white mb-3">Upload Data File</h3>
        <FileUpload onFileUpload={handleFileUpload} moduleType={moduleType} />

        {/* PROCESS BUTTON — big, always visible when file loaded */}
        {file && (
          <div className="mt-4">
            <button onClick={handleProcess} disabled={isProcessing}
              className="w-full py-3 px-4 rounded-xl text-white font-bold text-base transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ background: isProcessing ? '#153d70' : 'linear-gradient(135deg, #1a4b8a, #476faf)', border: '1px solid #476faf' }}>
              {isProcessing ? (
                <span className="flex items-center justify-center gap-2"><Loader2 className="w-5 h-5 animate-spin" /> Processing...</span>
              ) : (
                <span className="flex items-center justify-center gap-2">▶ Process {title}</span>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-900/30 border border-red-700 rounded-xl p-4 flex items-start gap-3">
          <XCircle className="w-5 h-5 text-red-400 mt-0.5 flex-shrink-0" />
          <div><p className="text-sm font-medium text-red-300">Error</p><p className="text-sm text-red-200 mt-1">{error}</p></div>
        </div>
      )}

      {/* Data Preview */}
      {file && !result && <DataTable headers={file.headers} rows={file.data} title={`Preview: ${file.name}`} />}

      {/* Result */}
      {result && file && <ReportDisplay type={moduleType} result={result} />}

      {/* Empty state */}
      {!file && (
        <div className="text-center py-12">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: '#0f2b4c' }}>
            <svg className="w-8 h-8" style={{ color: '#476faf' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          </div>
          <p className="text-white font-medium">Upload any file to get started</p>
        </div>
      )}
    </div>
  );
}
