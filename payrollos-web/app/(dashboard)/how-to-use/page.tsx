'use client';

import { useState } from 'react';
import {
  Clock, DollarSign, TrendingUp, Shield, BarChart3, BookOpen,
  FileSpreadsheet, Upload, CheckCircle, ArrowRight, Play, Layers,
  Database, Download, ChevronDown, ChevronUp
} from 'lucide-react';

interface Step {
  id: number;
  title: string;
  desc: string;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
}

interface ModuleGuide {
  module: string;
  icon: React.ReactNode;
  color: string;
  border: string;
  csvColumns: string[];
  steps: string[];
  tip: string;
}

const STEPS: Step[] = [
  { id: 1, title: 'Upload Your File', desc: 'Drag & drop or click to browse. Supports CSV and Excel (.xls/.xlsx).', icon: <Upload className="w-5 h-5" />, color: '#3b82f6', bgColor: '#1e3a5f' },
  { id: 2, title: 'Auto-Detection', desc: 'The app reads your column headers and automatically identifies the data type (Payroll, AP, AR, etc.).', icon: <CheckCircle className="w-5 h-5" />, color: '#10b981', bgColor: '#0d3320' },
  { id: 3, title: 'Customize Columns', desc: 'Click the Settings icon to rename or remap columns if your file uses different header names.', icon: <FileSpreadsheet className="w-5 h-5" />, color: '#f59e0b', bgColor: '#3d2700' },
  { id: 4, title: 'Click Process', desc: 'Hit the Process button. The AI engine calculates taxes, aging, variances and flags exceptions.', icon: <Play className="w-5 h-5" />, color: '#8b5cf6', bgColor: '#2d1a5c' },
  { id: 5, title: 'Download Report', desc: 'Use PDF, Print, CSV, or JSON buttons to export. All data is also saved to your database.', icon: <Download className="w-5 h-5" />, color: '#f97316', bgColor: '#3d1a00' },
];

const MODULES: ModuleGuide[] = [
  {
    module: 'Timesheets',
    icon: <Clock className="w-5 h-5" />,
    color: '#3b82f6', border: '#1a4b8a',
    csvColumns: ['emp_id', 'name', 'department', 'hours_worked', 'hourly_rate'],
    steps: [
      'Go to Timesheets module',
      'Upload your timesheet CSV/Excel',
      'System calculates regular hours (up to 40/week) and overtime (1.5x)',
      'Flags employees with >20 overtime hours',
      'Download the summary with gross estimate',
    ],
    tip: 'One row per employee per day. The system groups by emp_id automatically.',
  },
  {
    module: 'Payroll & Salary',
    icon: <DollarSign className="w-5 h-5" />,
    color: '#10b981', border: '#166534',
    csvColumns: ['emp_id', 'name', 'department', 'basic_salary', 'house_rent', 'medical', 'conveyance'],
    steps: [
      'Go to Payroll Processing module',
      'Upload salary sheet CSV/Excel',
      'FBR income tax calculated automatically per Pakistani slabs',
      'EOBI (1% employee, 5% employer) deducted',
      'Leave Without Pay, loans auto-deducted',
      'Results saved to database — view in My Work',
    ],
    tip: 'If you leave house_rent/medical blank, the system defaults to 45%/10% of basic salary.',
  },
  {
    module: 'General Ledger',
    icon: <BookOpen className="w-5 h-5" />,
    color: '#f59e0b', border: '#92400e',
    csvColumns: [],
    steps: [
      'Go to General Ledger',
      'Click "+ Add Entry" to record a transaction',
      'Enter: Date, Description, Account name, Debit or Credit amount',
      'For AP: use account name containing "Payable" (e.g. "Accounts Payable")',
      'For AR: use account name containing "Receivable"',
      'These entries auto-appear in AP and AR modules',
    ],
    tip: 'Account names with "Payable" show in AP module. "Receivable" shows in AR module.',
  },
  {
    module: 'Accounts Payable',
    icon: <TrendingUp className="w-5 h-5" />,
    color: '#f97316', border: '#9a3412',
    csvColumns: ['invoice_no', 'vendor', 'category', 'amount', 'issue_date', 'due_date'],
    steps: [
      'Go to Accounts Payable module',
      'Upload vendor invoice CSV/Excel',
      'System calculates days outstanding and aging buckets (0-30, 31-60, 61-90, 90+)',
      'Flags overdue invoices and high-value (>PKR 500,000) entries',
      'Detects duplicate invoice numbers',
      'Saved invoices appear at top — data persists in database',
    ],
    tip: 'Dates must be in YYYY-MM-DD format (e.g. 2025-03-15).',
  },
  {
    module: 'Accounts Receivable',
    icon: <Shield className="w-5 h-5" />,
    color: '#8b5cf6', border: '#5b21b6',
    csvColumns: ['invoice_no', 'client', 'amount', 'amount_received', 'issue_date', 'due_date'],
    steps: [
      'Go to Accounts Receivable module',
      'Upload client invoice CSV/Excel',
      'System calculates collection rate, DSO (Days Sales Outstanding)',
      'Flags overdue accounts and bad debt risk (>90 days)',
      'Generates follow-up email templates for overdue clients',
      'Saved invoices show at top — data persists in database',
    ],
    tip: 'amount_received can be 0 for unpaid, partial, or equal to amount for fully collected.',
  },
  {
    module: 'Reconciliation',
    icon: <BarChart3 className="w-5 h-5" />,
    color: '#14b8a6', border: '#0f766e',
    csvColumns: ['description', 'bank_amount', 'book_amount'],
    steps: [
      'Go to Reconciliation module',
      'Upload a CSV with bank statement vs ledger entries side by side',
      'System matches rows where bank_amount equals book_amount',
      'Flags unmatched bank items (in bank, not in books)',
      'Flags unmatched ledger items (in books, not in bank)',
      'Shows total variance and reconciliation status',
    ],
    tip: 'Leave bank_amount=0 if only in books, or book_amount=0 if only in bank.',
  },
];

function ModuleCard({ guide }: { guide: ModuleGuide }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-xl overflow-hidden" style={{ border: `1px solid ${guide.border}`, background: '#0a1628' }}>
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-4 text-left"
        style={{ background: '#0f2b4c' }}
      >
        <div className="flex items-center gap-3">
          <div className="rounded-lg p-2" style={{ background: guide.border, color: guide.color }}>{guide.icon}</div>
          <p className="font-semibold text-white">{guide.module}</p>
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-ink-300" /> : <ChevronDown className="w-4 h-4 text-ink-300" />}
      </button>

      {open && (
        <div className="p-4 space-y-4">
          {/* Required columns */}
          {guide.csvColumns.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: '#7593c3' }}>Required CSV Columns</p>
              <div className="flex flex-wrap gap-1.5">
                {guide.csvColumns.map(col => (
                  <span key={col} className="text-xs font-mono px-2 py-1 rounded" style={{ background: '#153d70', border: '1px solid #1a4b8a', color: '#93c5fd' }}>{col}</span>
                ))}
              </div>
            </div>
          )}

          {/* Steps */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: '#7593c3' }}>Steps</p>
            <div className="space-y-1.5">
              {guide.steps.map((step, i) => (
                <div key={i} className="flex items-start gap-2.5">
                  <div className="rounded-full w-5 h-5 flex items-center justify-center flex-shrink-0 text-xs font-bold mt-0.5" style={{ background: guide.color, color: '#000' }}>{i + 1}</div>
                  <p className="text-sm text-white">{step}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Tip */}
          <div className="rounded-lg p-3" style={{ background: '#061324', border: `1px solid ${guide.border}` }}>
            <p className="text-xs" style={{ color: guide.color }}>💡 Tip: {guide.tip}</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default function HowToUsePage() {
  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-6 animate-fadeIn">

      {/* Header */}
      <div className="rounded-2xl p-6" style={{ background: 'linear-gradient(135deg, #0f2b4c, #1a4b8a)', border: '1px solid #1a4b8a' }}>
        <div className="flex items-center gap-3 mb-3">
          <div className="rounded-xl p-2" style={{ background: '#153d70' }}>
            <Play className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">How to Use PayrollOS</h1>
        </div>
        <p style={{ color: '#a3b7d7' }}>
          Complete step-by-step guide for every module — from uploading files to downloading reports.
        </p>
      </div>

      {/* Quick flow */}
      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wider mb-3" style={{ color: '#7593c3' }}>The 5-Step Flow (Same for Every Module)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
          {STEPS.map((step, i) => (
            <div key={step.id} className="flex sm:flex-col items-center gap-3">
              <div className="rounded-xl p-4 flex-1 sm:w-full text-center" style={{ background: step.bgColor, border: `1px solid ${step.color}33` }}>
                <div className="rounded-full w-8 h-8 flex items-center justify-center mx-auto mb-2" style={{ background: step.color }}>
                  {step.icon}
                </div>
                <p className="text-xs font-bold text-white mb-1">{step.title}</p>
                <p className="text-[10px] leading-tight" style={{ color: '#a3b7d7' }}>{step.desc}</p>
              </div>
              {i < STEPS.length - 1 && (
                <ArrowRight className="w-4 h-4 flex-shrink-0 sm:hidden" style={{ color: '#476faf' }} />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Multi-sheet guide */}
      <div className="rounded-xl p-5" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
        <div className="flex items-center gap-2 mb-3">
          <Layers className="w-5 h-5 text-blue-400" />
          <h2 className="font-semibold text-white">Working with Multiple Excel Sheets</h2>
        </div>
        <div className="space-y-2 text-sm" style={{ color: '#a3b7d7' }}>
          <p><span className="text-white font-medium">Option A — Single sheet at a time:</span> Upload your Excel in any module. If it has multiple sheets, tabs appear at the top — click a sheet to switch to it, then Process.</p>
          <p><span className="text-white font-medium">Option B — Process all sheets at once:</span> Go to <span className="text-blue-300">Reports</span> page → Workbook Processor tab. Upload your Excel, each sheet is auto-detected. Assign a module type to each sheet and click "Process All".</p>
        </div>
        <div className="mt-3 rounded-lg p-3 text-xs" style={{ background: '#061324', border: '1px solid #1a4b8a' }}>
          <p className="text-green-400 font-medium mb-1">💡 Example Multi-Sheet Workbook:</p>
          <p style={{ color: '#7593c3' }}>Sheet1: "Employees" → Payroll data → processes as Payroll</p>
          <p style={{ color: '#7593c3' }}>Sheet2: "Vendors" → Invoice data with vendor column → processes as AP</p>
          <p style={{ color: '#7593c3' }}>Sheet3: "Clients" → Invoice data with client column → processes as AR</p>
        </div>
      </div>

      {/* Data persistence note */}
      <div className="rounded-xl p-5" style={{ background: '#0d2b1a', border: '1px solid #166534' }}>
        <div className="flex items-center gap-2 mb-2">
          <Database className="w-5 h-5 text-green-400" />
          <h2 className="font-semibold text-white">Where Your Data is Saved</h2>
        </div>
        <div className="grid grid-cols-2 gap-2 text-sm">
          {[
            { label: 'AP Invoices', where: 'Database → visible in AP module + My Work' },
            { label: 'AR Invoices', where: 'Database → visible in AR module + My Work' },
            { label: 'Payroll Records', where: 'Database → visible in My Work' },
            { label: 'Reconciliations', where: 'Database → visible in My Work' },
            { label: 'Ledger Entries', where: 'Database → visible in General Ledger, AP, AR' },
            { label: 'Audit Trail', where: 'Database → visible in My Work (all actions)' },
          ].map(item => (
            <div key={item.label} className="rounded-lg p-2" style={{ background: '#061324' }}>
              <p className="text-xs font-medium text-white">{item.label}</p>
              <p className="text-[10px] mt-0.5" style={{ color: '#7593c3' }}>{item.where}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Module-by-module guide */}
      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wider mb-3" style={{ color: '#7593c3' }}>Module-by-Module Guide</h2>
        <div className="space-y-2">
          {MODULES.map(guide => (
            <ModuleCard key={guide.module} guide={guide} />
          ))}
        </div>
      </div>

      {/* Sample CSV formats */}
      <div className="rounded-xl p-5" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
        <h2 className="font-semibold text-white mb-3">Sample CSV Format — Copy & Use</h2>
        <div className="space-y-3">
          {[
            {
              label: 'Payroll CSV',
              color: '#10b981',
              sample: `emp_id,name,department,basic_salary,house_rent,medical,conveyance
EMP001,Ahmed Khan,Finance,80000,36000,8000,8000
EMP002,Sara Ali,HR,60000,27000,6000,6000`,
            },
            {
              label: 'AP CSV (Vendor Invoices)',
              color: '#f97316',
              sample: `invoice_no,vendor,category,amount,issue_date,due_date
INV-001,ABC Supplies,Office,150000,2025-01-01,2025-02-01
INV-002,XYZ Services,IT,320000,2025-01-10,2025-02-10`,
            },
            {
              label: 'AR CSV (Client Invoices)',
              color: '#8b5cf6',
              sample: `invoice_no,client,amount,amount_received,issue_date,due_date
INV-A001,Company Alpha,500000,500000,2025-01-05,2025-02-05
INV-A002,Company Beta,300000,0,2025-01-15,2025-02-15`,
            },
            {
              label: 'Reconciliation CSV',
              color: '#14b8a6',
              sample: `description,bank_amount,book_amount
Salary Jan,500000,500000
Vendor Payment,120000,0
Office Rent,0,80000`,
            },
          ].map(item => (
            <div key={item.label}>
              <p className="text-xs font-semibold mb-1" style={{ color: item.color }}>{item.label}</p>
              <pre className="text-[10px] p-3 rounded-lg overflow-x-auto" style={{ background: '#061324', color: '#93c5fd', border: '1px solid #1a4b8a', fontFamily: 'monospace' }}>
                {item.sample}
              </pre>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
