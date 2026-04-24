'use client';

import { useState } from 'react';
import { FileSpreadsheet, Download, Clock, Users, DollarSign, TrendingUp, Shield, BarChart3, CheckCircle, FileText, Layers } from 'lucide-react';
import {
  generateTimesheetReport,
  generatePayrollRegister,
  generateAPAgingReport,
  generateARCollectionReport,
  generateReconciliationReport,
  generateFinancialSnapshot,
  generateDepartmentWiseReport,
  ReportType,
} from '@/lib/excelReportGenerator';
import FileUpload from '@/components/FileUpload';
import WorkbookProcessor from '@/components/WorkbookProcessor';
import { UploadedFile } from '@/types';

const REPORTS: { value: ReportType; label: string; icon: React.ReactNode; description: string; category: string }[] = [
  { value: 'timesheet_summary', label: 'Timesheet Summary', icon: <Clock className="w-5 h-5" />, description: 'Hours worked, overtime, exceptions by employee', category: 'Timesheets' },
  { value: 'payroll_register', label: 'Payroll Register', icon: <DollarSign className="w-5 h-5" />, description: 'Full payroll with VLOOKUP, Pivot Tables, SUMIFS', category: 'Payroll' },
  { value: 'department_wise', label: 'Department-Wise', icon: <Users className="w-5 h-5" />, description: 'Department totals with SUMIFS formulas', category: 'Payroll' },
  { value: 'ap_aging', label: 'AP Aging Report', icon: <TrendingUp className="w-5 h-5" />, description: 'Vendor invoice aging, payment priority queue', category: 'AP' },
  { value: 'ar_collection', label: 'AR Collection', icon: <Shield className="w-5 h-5" />, description: 'Collection rate, DSO, follow-up email templates', category: 'AR' },
  { value: 'reconciliation', label: 'Reconciliation', icon: <BarChart3 className="w-5 h-5" />, description: 'Bank vs ledger variance, unmatched items', category: 'Reconciliation' },
  { value: 'monthly_summary', label: 'Monthly Summary', icon: <FileText className="w-5 h-5" />, description: 'Monthly financial KPIs and trends', category: 'Summary' },
  { value: 'financial_snapshot', label: 'Full Snapshot', icon: <FileSpreadsheet className="w-5 h-5" />, description: 'Combined payroll + AP + AR KPI dashboard', category: 'Summary' },
];

export default function ReportsPage() {
  const [tab, setTab] = useState<'reports' | 'workbook'>('reports');
  const [file, setFile] = useState<UploadedFile | null>(null);
  const [generated, setGenerated] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleFileUpload = (uploaded: UploadedFile) => {
    setFile(uploaded);
    setGenerated([]);
  };

  const handleGenerate = async (reportType: ReportType) => {
    if (!file) return;
    setIsGenerating(true);
    await new Promise(r => setTimeout(r, 300));
    switch (reportType) {
      case 'timesheet_summary': generateTimesheetReport(file.data); break;
      case 'payroll_register': generatePayrollRegister(file.data); break;
      case 'ap_aging': generateAPAgingReport(file.data); break;
      case 'ar_collection': generateARCollectionReport(file.data); break;
      case 'reconciliation': generateReconciliationReport(file.data); break;
      case 'department_wise': generateDepartmentWiseReport(file.data); break;
      case 'financial_snapshot': generateFinancialSnapshot(file.data, [], []); break;
      case 'monthly_summary': generatePayrollRegister(file.data); break;
    }
    const label = REPORTS.find(r => r.value === reportType)?.label || reportType;
    setGenerated(prev => [...prev, label]);
    setIsGenerating(false);
  };

  const handleGenerateAll = async () => {
    if (!file) return;
    setIsGenerating(true);
    for (const report of REPORTS) {
      switch (report.value) {
        case 'timesheet_summary': generateTimesheetReport(file.data); break;
        case 'payroll_register': generatePayrollRegister(file.data); break;
        case 'ap_aging': generateAPAgingReport(file.data); break;
        case 'ar_collection': generateARCollectionReport(file.data); break;
        case 'reconciliation': generateReconciliationReport(file.data); break;
        case 'department_wise': generateDepartmentWiseReport(file.data); break;
        case 'financial_snapshot': generateFinancialSnapshot(file.data, [], []); break;
        case 'monthly_summary': generatePayrollRegister(file.data); break;
      }
      await new Promise(r => setTimeout(r, 200));
    }
    setGenerated(REPORTS.map(r => r.label));
    setIsGenerating(false);
  };

  const grouped = REPORTS.reduce((acc, r) => {
    if (!acc[r.category]) acc[r.category] = [];
    acc[r.category].push(r);
    return acc;
  }, {} as Record<string, typeof REPORTS>);

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex items-start gap-4 rounded-xl p-5" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
        <div className="rounded-lg p-3" style={{ background: '#1a4b8a' }}>
          <FileSpreadsheet className="w-6 h-6 text-white" />
        </div>
        <div className="flex-1">
          <h1 className="text-xl md:text-2xl font-bold text-white">Reports & Workbook Processor</h1>
          <p className="text-sm mt-1" style={{ color: '#a3b7d7' }}>
            Generate Excel reports or process a multi-sheet workbook across all modules at once
          </p>
        </div>
        {file && (
          <button
            onClick={handleGenerateAll}
            disabled={isGenerating}
            className="px-5 py-2.5 rounded-xl text-sm font-bold text-white transition-all disabled:opacity-50 hover:shadow-lg"
            style={{ background: 'linear-gradient(135deg, #1a4b8a, #476faf)', border: '1px solid #476faf' }}
          >
            {isGenerating ? 'Generating...' : 'Generate All Reports'}
          </button>
        )}
      </div>

      {/* Tab switcher */}
      <div className="flex gap-2">
        {[
          { key: 'reports', label: 'Excel Reports', icon: <FileSpreadsheet className="w-4 h-4" /> },
          { key: 'workbook', label: 'Multi-Sheet Processor', icon: <Layers className="w-4 h-4" /> },
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as 'reports' | 'workbook')}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all"
            style={{
              background: tab === t.key ? '#1a4b8a' : '#0f2b4c',
              border: `1px solid ${tab === t.key ? '#476faf' : '#1a4b8a'}`,
              color: tab === t.key ? '#ffffff' : '#a3b7d7',
            }}
          >
            {t.icon}{t.label}
          </button>
        ))}
      </div>

      {/* Workbook Processor tab */}
      {tab === 'workbook' && (
        <div className="rounded-xl p-5" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
          <p className="text-sm font-semibold text-white mb-1">Multi-Sheet Workbook Processor</p>
          <p className="text-xs mb-4" style={{ color: '#7593c3' }}>
            Upload one Excel file with multiple sheets. Each sheet is auto-detected and can be processed for its module independently or all at once.
          </p>
          <WorkbookProcessor />
        </div>
      )}

      {/* Reports tab */}
      {tab === 'reports' && <>
      {/* Upload */}
      <div className="rounded-xl border p-5" style={{ background: '#0f2b4c', borderColor: '#1a4b8a' }}>
        <h3 className="text-sm font-semibold text-white mb-3">Upload Data Source</h3>
        <FileUpload onFileUpload={handleFileUpload} />
        {file && (
          <p className="text-xs mt-3" style={{ color: '#7593c3' }}>
            Loaded: {file.name} — {file.data.length} records — {file.headers.length} columns
          </p>
        )}
      </div>

      {!file && (
        <div className="text-center py-12">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: '#0f2b4c' }}>
            <Download className="w-8 h-8" style={{ color: '#476faf' }} />
          </div>
          <p className="font-medium text-white">Upload a file to generate reports</p>
          <p className="text-sm mt-1" style={{ color: '#7593c3' }}>CSV or Excel — salary sheets, ledger entries, invoices</p>
        </div>
      )}

      {/* Report Cards */}
      {file && Object.entries(grouped).map(([category, reports]) => (
        <div key={category}>
          <h3 className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: '#7593c3' }}>{category}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {reports.map(report => {
              const isGenerated = generated.includes(report.label);
              return (
                <button
                  key={report.value}
                  onClick={() => handleGenerate(report.value)}
                  disabled={isGenerating}
                  className="group text-left rounded-xl p-4 transition-all hover:shadow-lg hover:-translate-y-0.5 disabled:opacity-50"
                  style={{
                    background: isGenerated ? '#0d3320' : '#0f2b4c',
                    border: `1px solid ${isGenerated ? '#16a34a' : '#1a4b8a'}`,
                  }}
                  onMouseEnter={(e) => { if (!isGenerated) e.currentTarget.style.borderColor = '#476faf'; }}
                  onMouseLeave={(e) => { if (!isGenerated) e.currentTarget.style.borderColor = '#1a4b8a'; }}
                >
                  <div className="flex items-start justify-between">
                    <div className="rounded-lg p-2" style={{ background: isGenerated ? '#166534' : '#1a4b8a', color: '#ffffff' }}>
                      {report.icon}
                    </div>
                    {isGenerated && <CheckCircle className="w-5 h-5 text-green-400" />}
                  </div>
                  <h4 className="font-semibold mt-3 text-sm text-white">{report.label}</h4>
                  <p className="text-xs mt-1" style={{ color: '#7593c3' }}>{report.description}</p>
                  <div className="flex items-center gap-1 mt-3 text-xs opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: '#a3b7d7' }}>
                    <Download className="w-3.5 h-3.5" />
                    Generate &amp; Download
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ))}
      </>}
    </div>
  );
}
