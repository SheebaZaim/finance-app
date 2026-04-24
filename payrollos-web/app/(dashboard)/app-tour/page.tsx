'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Play, Pause, SkipForward, SkipBack, RotateCcw,
  Clock, DollarSign, TrendingUp, Shield, BarChart3,
  BookOpen, FileSpreadsheet, History, CheckCircle,
  AlertTriangle, Database, Download, FileText, Layers
} from 'lucide-react';

const PKR = (n: number) => 'PKR ' + n.toLocaleString('en-PK');

// ─── Scene Data ────────────────────────────────────────────────────────────────
const SCENES = [
  {
    id: 'welcome', module: 'PayrollOS', icon: '🚀', color: '#476faf', duration: 5,
    narrator: 'Welcome to PayrollOS — an all-in-one payroll and accounting suite for Pakistani businesses. Process timesheets, run payroll, manage AP/AR, maintain your ledger, and reconcile your bank — all in one place.',
  },
  {
    id: 'timesheets', module: 'Timesheets', icon: '⏱️', color: '#3b82f6', duration: 9,
    narrator: 'In the Timesheets module, upload your daily or weekly employee attendance CSV. The system auto-calculates regular hours (up to 40/week) and overtime at 1.5× rate. It flags anyone exceeding 20 overtime hours.',
  },
  {
    id: 'payroll', module: 'Payroll', icon: '💰', color: '#10b981', duration: 10,
    narrator: 'The Payroll module downloads a ready-made salary sheet template. Fill it in and upload. FBR income tax is calculated per Pakistani slabs, EOBI at 1%, loan deductions and leave-without-pay applied automatically. One click generates salary slips for all employees.',
  },
  {
    id: 'ledger', module: 'General Ledger', icon: '📒', color: '#f59e0b', duration: 7,
    narrator: 'The General Ledger uses double-entry bookkeeping. Record any transaction with a debit or credit. Accounts named "Payable" auto-appear in AP, and "Receivable" entries auto-appear in AR — fully interconnected.',
  },
  {
    id: 'ap', module: 'Accounts Payable', icon: '📤', color: '#f97316', duration: 9,
    narrator: 'Accounts Payable processes vendor invoices. Upload your AP CSV and the system calculates days outstanding, assigns aging buckets (0–30, 31–60, 61–90, 90+ days), flags overdue invoices and high-value entries above PKR 500,000, and detects duplicates.',
  },
  {
    id: 'ar', module: 'Accounts Receivable', icon: '📥', color: '#8b5cf6', duration: 9,
    narrator: 'Accounts Receivable tracks what clients owe you. Upload client invoices and get collection rate, DSO (Days Sales Outstanding), bad debt risk flags, and auto-generated follow-up email templates for overdue accounts.',
  },
  {
    id: 'reconciliation', module: 'Reconciliation', icon: '🔗', color: '#14b8a6', duration: 10,
    narrator: 'The Reconciliation module is fully ledger-aware. Set a date range, upload your bank statement, and the system pulls all General Ledger entries for that period from the database — then matches bank rows against ledger entries by amount and description.',
  },
  {
    id: 'reports', module: 'Reports', icon: '📊', color: '#6366f1', duration: 8,
    narrator: 'The Reports module generates Excel workbooks with live VLOOKUP and SUMIFS formulas, department-wise summaries, and pivot-ready data. The Multi-Sheet Processor lets you upload one Excel workbook and process every sheet for its module in one click.',
  },
  {
    id: 'mywork', module: 'My Work', icon: '🗄️', color: '#a3b7d7', duration: 6,
    narrator: 'My Work shows every record you have ever processed — AP invoices, AR invoices, payroll runs, reconciliations, and audit logs — all retrieved from PostgreSQL. Your data is safe and permanent, never lost.',
  },
  {
    id: 'done', module: 'Complete', icon: '✅', color: '#22c55e', duration: 5,
    narrator: 'That\'s the full PayrollOS suite. Every module saves to your database. Download reports as PDF, Excel, CSV, or JSON. Use the How to Use page for step-by-step instructions and sample CSV templates for each module.',
  },
];

// ─── Animated Scene Content ────────────────────────────────────────────────────

function SceneWelcome({ tick }: { tick: number }) {
  const modules = [
    { label: 'Timesheets', color: '#3b82f6', icon: <Clock className="w-4 h-4" /> },
    { label: 'Payroll & Salary Slips', color: '#10b981', icon: <DollarSign className="w-4 h-4" /> },
    { label: 'General Ledger', color: '#f59e0b', icon: <BookOpen className="w-4 h-4" /> },
    { label: 'Accounts Payable', color: '#f97316', icon: <TrendingUp className="w-4 h-4" /> },
    { label: 'Accounts Receivable', color: '#8b5cf6', icon: <Shield className="w-4 h-4" /> },
    { label: 'Bank Reconciliation', color: '#14b8a6', icon: <BarChart3 className="w-4 h-4" /> },
    { label: 'Excel Reports', color: '#6366f1', icon: <FileSpreadsheet className="w-4 h-4" /> },
    { label: 'My Work (Database)', color: '#a3b7d7', icon: <Database className="w-4 h-4" /> },
  ];
  return (
    <div className="flex flex-col items-center justify-center h-full gap-5">
      <div className={`transition-all duration-700 ${tick >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <div className="text-4xl font-black text-white text-center">PayrollOS</div>
        <div className="text-center mt-1" style={{ color: '#a3b7d7' }}>Complete Payroll & Accounting Suite</div>
      </div>
      <div className="grid grid-cols-2 gap-2 w-full max-w-sm">
        {modules.map((m, i) => (
          <div
            key={m.label}
            className="flex items-center gap-2 rounded-lg px-3 py-2 transition-all duration-500"
            style={{
              background: '#0f2b4c', border: `1px solid ${m.color}`,
              opacity: tick >= i + 2 ? 1 : 0,
              transform: tick >= i + 2 ? 'translateX(0)' : 'translateX(-10px)',
            }}
          >
            <span style={{ color: m.color }}>{m.icon}</span>
            <span className="text-xs text-white font-medium">{m.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function SceneTimesheets({ tick }: { tick: number }) {
  const employees = [
    { id: 'EMP001', name: 'Ahmed Khan', dept: 'Finance', hours: 45, ot: 5, status: 'APPROVED' },
    { id: 'EMP002', name: 'Sara Ali', dept: 'HR', hours: 38, ot: 0, status: 'APPROVED' },
    { id: 'EMP003', name: 'Bilal Ahmed', dept: 'IT', hours: 62, ot: 22, status: 'FLAGGED' },
    { id: 'EMP004', name: 'Fatima Malik', dept: 'Ops', hours: 40, ot: 0, status: 'APPROVED' },
  ];
  return (
    <div className="h-full flex flex-col gap-3">
      {/* Upload zone */}
      <div className={`rounded-lg p-3 border-2 border-dashed text-center transition-all duration-700 ${tick >= 1 ? 'opacity-100' : 'opacity-0'}`}
        style={{ borderColor: tick >= 2 ? '#22c55e' : '#476faf', background: tick >= 2 ? '#0d3320' : '#0f2b4c' }}>
        {tick < 2
          ? <p className="text-xs" style={{ color: '#7593c3' }}>📁 Drop timesheet CSV here or click to browse</p>
          : <p className="text-xs text-green-400 font-medium">✅ timesheets_january.csv — 4 employees · 7 columns</p>}
      </div>
      {/* Table */}
      <div className="flex-1 rounded-lg overflow-hidden" style={{ border: '1px solid #1a4b8a' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
          <thead><tr style={{ background: '#153d70' }}>
            {['Emp ID', 'Name', 'Dept', 'Hours', 'OT Hrs', 'Status'].map(h => (
              <th key={h} style={{ padding: '5px 8px', textAlign: 'left', color: '#a3b7d7' }}>{h}</th>
            ))}
          </tr></thead>
          <tbody>
            {employees.map((e, i) => (
              <tr key={e.id} style={{
                borderTop: '1px solid #1a4b8a', background: i % 2 === 0 ? '#061324' : '#0a1f38',
                opacity: tick >= i + 3 ? 1 : 0, transition: 'opacity 0.4s',
              }}>
                <td style={{ padding: '5px 8px', color: '#7593c3' }}>{e.id}</td>
                <td style={{ padding: '5px 8px', color: 'white' }}>{e.name}</td>
                <td style={{ padding: '5px 8px', color: '#a3b7d7' }}>{e.dept}</td>
                <td style={{ padding: '5px 8px', color: '#3b82f6' }}>{e.hours}h</td>
                <td style={{ padding: '5px 8px', color: e.ot > 20 ? '#f97316' : '#a3b7d7' }}>{e.ot}h {e.ot > 20 ? '⚠️' : ''}</td>
                <td style={{ padding: '5px 8px' }}>
                  <span style={{ padding: '1px 6px', borderRadius: 3, fontSize: 10, fontWeight: 700,
                    background: e.status === 'FLAGGED' ? '#3d2700' : '#0d3320',
                    color: e.status === 'FLAGGED' ? '#fbbf24' : '#4ade80' }}>{e.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Summary */}
      {tick >= 8 && (
        <div className="grid grid-cols-3 gap-2">
          {[{ l: 'Total Employees', v: '4', c: '#3b82f6' }, { l: 'Regular Hours', v: '145h', c: '#10b981' }, { l: 'Overtime Hours', v: '27h', c: '#f59e0b' }].map(k => (
            <div key={k.l} className="rounded-lg p-2 text-center" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
              <p style={{ fontSize: 9, color: '#7593c3' }}>{k.l}</p>
              <p style={{ fontSize: 14, fontWeight: 700, color: k.c }}>{k.v}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ScenePayroll({ tick }: { tick: number }) {
  const employees = [
    { id: 'EMP001', name: 'Ahmed Khan', basic: 80000, gross: 104000, tax: 1875, net: 101385 },
    { id: 'EMP002', name: 'Sara Ali', basic: 65000, gross: 84500, tax: 0, net: 83655 },
    { id: 'EMP003', name: 'Bilal Ahmed', basic: 120000, gross: 171000, tax: 13688, net: 155602 },
  ];
  return (
    <div className="h-full flex flex-col gap-3">
      {/* Download template */}
      <div className={`rounded-lg p-3 flex items-center justify-between transition-all duration-500 ${tick >= 1 ? 'opacity-100' : 'opacity-0'}`}
        style={{ background: '#0d3320', border: '1px solid #166534' }}>
        <div>
          <p className="text-xs font-semibold text-white">Salary Sheet Template</p>
          <p style={{ fontSize: 10, color: '#86efac' }}>Pre-built Excel with live FBR tax formulas</p>
        </div>
        <div className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold" style={{ background: '#166534', color: '#86efac' }}>
          <Download className="w-3 h-3" /> Download
        </div>
      </div>
      {/* Table */}
      <div className="flex-1 rounded-lg overflow-hidden" style={{ border: '1px solid #1a4b8a' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
          <thead><tr style={{ background: '#153d70' }}>
            {['Employee', 'Basic', 'Gross', 'FBR Tax', 'Net Pay'].map(h => (
              <th key={h} style={{ padding: '5px 8px', textAlign: 'left', color: '#a3b7d7' }}>{h}</th>
            ))}
          </tr></thead>
          <tbody>
            {employees.map((e, i) => (
              <tr key={e.id} style={{
                borderTop: '1px solid #1a4b8a', background: i % 2 === 0 ? '#061324' : '#0a1f38',
                opacity: tick >= i + 3 ? 1 : 0, transition: 'opacity 0.4s',
              }}>
                <td style={{ padding: '5px 8px', color: 'white' }}>{e.name}</td>
                <td style={{ padding: '5px 8px', color: '#7593c3' }}>{PKR(e.basic)}</td>
                <td style={{ padding: '5px 8px', color: '#3b82f6' }}>{PKR(e.gross)}</td>
                <td style={{ padding: '5px 8px', color: '#f97316' }}>{e.tax > 0 ? PKR(e.tax) : '—'}</td>
                <td style={{ padding: '5px 8px', color: '#10b981', fontWeight: 700 }}>{PKR(e.net)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Salary slip button */}
      {tick >= 8 && (
        <div className="rounded-lg p-3 flex items-center gap-3" style={{ background: '#0d3320', border: '1px solid #22c55e' }}>
          <FileText className="w-5 h-5 text-green-400" />
          <div>
            <p className="text-xs font-semibold text-white">Salary Slips (All) — 3 employees</p>
            <p style={{ fontSize: 10, color: '#86efac' }}>PDF with earnings & deductions table per employee</p>
          </div>
        </div>
      )}
    </div>
  );
}

function SceneLedger({ tick }: { tick: number }) {
  const entries = [
    { date: '2025-01-05', desc: 'Office Supplies', account: 'Expenses', debit: 15000, credit: 0 },
    { date: '2025-01-08', desc: 'Vendor ABC Payment', account: 'Accounts Payable', debit: 0, credit: 120000 },
    { date: '2025-01-12', desc: 'Client Beta Invoice', account: 'Accounts Receivable', debit: 300000, credit: 0 },
    { date: '2025-01-15', desc: 'Salary Jan 2025', account: 'Salary Expense', debit: 340642, credit: 0 },
  ];
  return (
    <div className="h-full flex flex-col gap-3">
      {/* Add entry form */}
      {tick >= 1 && (
        <div className="rounded-lg p-3" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
          <p className="text-xs font-semibold text-white mb-2">+ Add Ledger Entry</p>
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: 'Date', value: tick >= 2 ? '2025-01-15' : '' },
              { label: 'Account', value: tick >= 3 ? 'Accounts Payable' : '' },
              { label: 'Debit', value: tick >= 4 ? '0' : '' },
              { label: 'Credit', value: tick >= 5 ? '120,000' : '' },
            ].map(f => (
              <div key={f.label}>
                <p style={{ fontSize: 9, color: '#7593c3', marginBottom: 2 }}>{f.label}</p>
                <div className="rounded px-2 py-1 text-xs text-white" style={{ background: '#153d70', border: '1px solid #1a4b8a', minHeight: 20 }}>
                  {f.value}
                  {f.value && <span className="animate-pulse">|</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* Entries table */}
      <div className="flex-1 rounded-lg overflow-hidden" style={{ border: '1px solid #1a4b8a' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
          <thead><tr style={{ background: '#153d70' }}>
            {['Date', 'Description', 'Account', 'Debit', 'Credit'].map(h => (
              <th key={h} style={{ padding: '5px 8px', textAlign: 'left', color: '#a3b7d7' }}>{h}</th>
            ))}
          </tr></thead>
          <tbody>
            {entries.map((e, i) => (
              <tr key={i} style={{
                borderTop: '1px solid #1a4b8a', background: i % 2 === 0 ? '#061324' : '#0a1f38',
                opacity: tick >= i + 4 ? 1 : 0, transition: 'opacity 0.4s',
              }}>
                <td style={{ padding: '5px 8px', color: '#7593c3' }}>{e.date}</td>
                <td style={{ padding: '5px 8px', color: 'white' }}>{e.desc}</td>
                <td style={{ padding: '5px 8px' }}>
                  <span style={{ fontSize: 9, padding: '1px 5px', borderRadius: 3,
                    background: e.account.includes('Payable') ? '#3d1a00' : e.account.includes('Receivable') ? '#1a1040' : '#1a3a1a',
                    color: e.account.includes('Payable') ? '#fb923c' : e.account.includes('Receivable') ? '#a78bfa' : '#4ade80',
                  }}>{e.account}</span>
                </td>
                <td style={{ padding: '5px 8px', color: '#3b82f6' }}>{e.debit > 0 ? PKR(e.debit) : '—'}</td>
                <td style={{ padding: '5px 8px', color: '#f97316' }}>{e.credit > 0 ? PKR(e.credit) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {tick >= 9 && (
        <div className="text-xs rounded-lg p-2 text-center" style={{ background: '#0d3320', color: '#86efac' }}>
          ✅ "Accounts Payable" entries auto-appear in AP module · "Receivable" in AR module
        </div>
      )}
    </div>
  );
}

function SceneAP({ tick }: { tick: number }) {
  const invoices = [
    { no: 'INV-001', vendor: 'ABC Supplies', amount: 150000, days: 12, aging: 'CURRENT', status: 'PENDING', flags: [] },
    { no: 'INV-002', vendor: 'XYZ Services', amount: 620000, days: 45, aging: '31-60 days', status: 'OVERDUE', flags: ['HIGH_VALUE'] },
    { no: 'INV-003', vendor: 'Tech Corp', amount: 85000, days: 95, aging: '90+ days', status: 'OVERDUE', flags: [] },
    { no: 'INV-001', vendor: 'ABC Supplies', amount: 150000, days: 0, aging: 'CURRENT', status: 'PENDING', flags: ['DUPLICATE'] },
  ];
  return (
    <div className="h-full flex flex-col gap-3">
      {tick >= 1 && (
        <div className="rounded-lg p-2 text-center border-2 border-dashed text-xs" style={{ borderColor: tick >= 2 ? '#22c55e' : '#476faf', color: tick >= 2 ? '#4ade80' : '#7593c3', background: tick >= 2 ? '#0d3320' : 'transparent' }}>
          {tick >= 2 ? '✅ ap_invoices.csv loaded — 4 invoices' : '📁 Drop AP CSV here (invoice_no, vendor, amount, due_date)'}
        </div>
      )}
      <div className="flex-1 rounded-lg overflow-hidden" style={{ border: '1px solid #1a4b8a' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 10 }}>
          <thead><tr style={{ background: '#153d70' }}>
            {['Invoice', 'Vendor', 'Amount', 'Days Out', 'Aging', 'Flags'].map(h => (
              <th key={h} style={{ padding: '5px 8px', textAlign: 'left', color: '#a3b7d7' }}>{h}</th>
            ))}
          </tr></thead>
          <tbody>
            {invoices.map((inv, i) => (
              <tr key={i} style={{
                borderTop: '1px solid #1a4b8a', background: inv.status === 'OVERDUE' ? '#1a0800' : i % 2 === 0 ? '#061324' : '#0a1f38',
                opacity: tick >= i + 3 ? 1 : 0, transition: 'opacity 0.5s',
              }}>
                <td style={{ padding: '5px 8px', color: '#7593c3' }}>{inv.no}</td>
                <td style={{ padding: '5px 8px', color: 'white' }}>{inv.vendor}</td>
                <td style={{ padding: '5px 8px', color: '#f97316', fontWeight: inv.amount > 500000 ? 700 : 400 }}>{PKR(inv.amount)}</td>
                <td style={{ padding: '5px 8px', color: inv.days > 60 ? '#ef4444' : '#a3b7d7' }}>{inv.days}d</td>
                <td style={{ padding: '5px 8px', fontSize: 9 }}>
                  <span style={{ padding: '1px 5px', borderRadius: 3, background: inv.days > 60 ? '#3d0f0f' : '#0f2b4c', color: inv.days > 60 ? '#f87171' : '#a3b7d7' }}>{inv.aging}</span>
                </td>
                <td style={{ padding: '5px 8px' }}>
                  {inv.flags.map(f => <span key={f} style={{ fontSize: 8, padding: '1px 4px', borderRadius: 3, marginRight: 2, background: f === 'DUPLICATE' ? '#3d0f0f' : '#3d2700', color: f === 'DUPLICATE' ? '#f87171' : '#fbbf24' }}>{f}</span>)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {tick >= 9 && (
        <div className="grid grid-cols-3 gap-2">
          {[{ l: 'Outstanding', v: PKR(855000), c: '#f97316' }, { l: 'Overdue', v: '2 invoices', c: '#ef4444' }, { l: 'High Value', v: '1 flagged', c: '#fbbf24' }].map(k => (
            <div key={k.l} className="rounded p-2 text-center" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
              <p style={{ fontSize: 9, color: '#7593c3' }}>{k.l}</p>
              <p style={{ fontSize: 11, fontWeight: 700, color: k.c }}>{k.v}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SceneAR({ tick }: { tick: number }) {
  const invoices = [
    { no: 'AR-001', client: 'Company Alpha', amount: 500000, received: 500000, status: 'COLLECTED', days: 0 },
    { no: 'AR-002', client: 'Company Beta', amount: 300000, received: 0, status: 'OVERDUE', days: 35 },
    { no: 'AR-003', client: 'Gamma Ltd', amount: 180000, received: 90000, status: 'PARTIAL', days: 18 },
  ];
  return (
    <div className="h-full flex flex-col gap-3">
      {tick >= 1 && (
        <div className="grid grid-cols-3 gap-2">
          {[
            { l: 'Collection Rate', v: tick >= 2 ? '59%' : '—', c: '#f59e0b' },
            { l: 'DSO', v: tick >= 3 ? '18 days' : '—', c: '#3b82f6' },
            { l: 'Bad Debt Risk', v: tick >= 4 ? '0' : '—', c: '#10b981' },
          ].map(k => (
            <div key={k.l} className="rounded-lg p-2 text-center" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
              <p style={{ fontSize: 9, color: '#7593c3' }}>{k.l}</p>
              <p style={{ fontSize: 14, fontWeight: 700, color: k.c }}>{k.v}</p>
            </div>
          ))}
        </div>
      )}
      <div className="flex-1 rounded-lg overflow-hidden" style={{ border: '1px solid #1a4b8a' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 10 }}>
          <thead><tr style={{ background: '#153d70' }}>
            {['Invoice', 'Client', 'Amount', 'Received', 'Status'].map(h => (
              <th key={h} style={{ padding: '5px 8px', textAlign: 'left', color: '#a3b7d7' }}>{h}</th>
            ))}
          </tr></thead>
          <tbody>
            {invoices.map((inv, i) => (
              <tr key={i} style={{
                borderTop: '1px solid #1a4b8a', background: i % 2 === 0 ? '#061324' : '#0a1f38',
                opacity: tick >= i + 4 ? 1 : 0, transition: 'opacity 0.4s',
              }}>
                <td style={{ padding: '5px 8px', color: '#7593c3' }}>{inv.no}</td>
                <td style={{ padding: '5px 8px', color: 'white' }}>{inv.client}</td>
                <td style={{ padding: '5px 8px', color: '#8b5cf6' }}>{PKR(inv.amount)}</td>
                <td style={{ padding: '5px 8px', color: '#10b981' }}>{PKR(inv.received)}</td>
                <td style={{ padding: '5px 8px' }}>
                  <span style={{ fontSize: 9, padding: '1px 5px', borderRadius: 3,
                    background: inv.status === 'COLLECTED' ? '#0d3320' : inv.status === 'OVERDUE' ? '#3d0f0f' : '#3d2700',
                    color: inv.status === 'COLLECTED' ? '#4ade80' : inv.status === 'OVERDUE' ? '#f87171' : '#fbbf24' }}>{inv.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {tick >= 8 && (
        <div className="rounded-lg p-2" style={{ background: '#0f1a40', border: '1px solid #5b21b6' }}>
          <p style={{ fontSize: 9, color: '#a78bfa', fontWeight: 700 }}>📧 Auto Follow-up Email Generated:</p>
          <p style={{ fontSize: 9, color: '#c4b5fd', marginTop: 2 }}>Subject: Payment Reminder — Invoice AR-002 | Dear Company Beta, Invoice AR-002 for PKR 300,000 is 35 days overdue...</p>
        </div>
      )}
    </div>
  );
}

function SceneReconciliation({ tick }: { tick: number }) {
  const matched = [
    { bank: 'Salary Payment Jan', amt: 340642, ledger: 'Salary Jan 2025', match: 'EXACT' },
    { bank: 'ABC Supplies Inv001', amt: 150000, ledger: 'Vendor ABC Payment', match: 'NEAR' },
  ];
  const unmatchedBank = [{ desc: 'ATM Withdrawal', amt: 50000 }];
  const unmatchedLedger = [{ desc: 'Office Supplies', amt: 15000, account: 'Expenses' }];
  return (
    <div className="h-full flex flex-col gap-2">
      {tick >= 1 && (
        <div className="flex gap-2">
          {[{ l: 'From Date', v: '2025-01-01' }, { l: 'To Date', v: '2025-01-31' }].map(f => (
            <div key={f.l} className="flex-1 rounded-lg px-2 py-1.5" style={{ background: '#153d70', border: '1px solid #1a4b8a' }}>
              <p style={{ fontSize: 9, color: '#7593c3' }}>{f.l}</p>
              <p className="text-xs text-white font-medium">{tick >= 2 ? f.v : '...'}</p>
            </div>
          ))}
        </div>
      )}
      {tick >= 3 && (
        <div className="rounded-lg px-3 py-2 text-xs text-center" style={{ background: '#0d3320', border: '1px solid #166534', color: '#86efac' }}>
          ✅ bank_statement_jan.csv loaded · Pulling 4 ledger entries from database for Jan 2025...
        </div>
      )}
      <div className="flex-1 space-y-2">
        {tick >= 4 && (
          <div className="rounded-lg overflow-hidden" style={{ border: '1px solid #166534' }}>
            <div className="px-3 py-1.5 flex items-center gap-2" style={{ background: '#0d3320' }}>
              <CheckCircle className="w-3 h-3 text-green-400" />
              <span className="text-xs text-green-300 font-semibold">Matched ({matched.length})</span>
            </div>
            {matched.map((m, i) => (
              <div key={i} className="px-3 py-1.5 flex items-center justify-between" style={{ borderTop: '1px solid #166534', background: '#061324', opacity: tick >= i + 5 ? 1 : 0, transition: 'opacity 0.4s' }}>
                <div><p style={{ fontSize: 10, color: 'white' }}>{m.bank}</p><p style={{ fontSize: 9, color: '#7593c3' }}>↔ {m.ledger}</p></div>
                <div className="text-right"><p style={{ fontSize: 10, color: '#10b981' }}>{PKR(m.amt)}</p><span style={{ fontSize: 8, padding: '1px 4px', borderRadius: 3, background: m.match === 'EXACT' ? '#0d3320' : '#3d2700', color: m.match === 'EXACT' ? '#4ade80' : '#fbbf24' }}>{m.match}</span></div>
              </div>
            ))}
          </div>
        )}
        {tick >= 8 && (
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg p-2" style={{ border: '1px solid #9a3412', background: '#1a0800' }}>
              <p style={{ fontSize: 9, color: '#fb923c', fontWeight: 700 }}>⚠️ In Bank, Not in Ledger (1)</p>
              <p style={{ fontSize: 9, color: '#a37c5a', marginTop: 2 }}>{unmatchedBank[0].desc} — {PKR(unmatchedBank[0].amt)}</p>
            </div>
            <div className="rounded-lg p-2" style={{ border: '1px solid #5b21b6', background: '#0f0a28' }}>
              <p style={{ fontSize: 9, color: '#a78bfa', fontWeight: 700 }}>📒 In Ledger, Not in Bank (1)</p>
              <p style={{ fontSize: 9, color: '#7c6aaa', marginTop: 2 }}>{unmatchedLedger[0].desc} — {PKR(unmatchedLedger[0].amt)}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SceneReports({ tick }: { tick: number }) {
  const reports = [
    { label: 'Payroll Register', icon: <DollarSign className="w-3 h-3" />, color: '#10b981', done: tick >= 3 },
    { label: 'SUMIFS by Department', icon: <FileSpreadsheet className="w-3 h-3" />, color: '#3b82f6', done: tick >= 4 },
    { label: 'Employee Lookup (VLOOKUP)', icon: <FileText className="w-3 h-3" />, color: '#8b5cf6', done: tick >= 5 },
    { label: 'AP Aging Report', icon: <TrendingUp className="w-3 h-3" />, color: '#f97316', done: tick >= 6 },
    { label: 'AR Collection', icon: <Shield className="w-3 h-3" />, color: '#a78bfa', done: tick >= 7 },
  ];
  return (
    <div className="h-full flex flex-col gap-3">
      {tick >= 1 && (
        <div className="rounded-lg p-2" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
          <div className="flex items-center gap-2 mb-1">
            <Layers className="w-3 h-3 text-blue-400" />
            <p className="text-xs font-semibold text-white">Multi-Sheet Workbook Processor</p>
          </div>
          <p style={{ fontSize: 9, color: '#7593c3' }}>Upload one Excel → each sheet auto-detected → process all modules at once</p>
        </div>
      )}
      <div className="space-y-1.5 flex-1">
        {reports.map((r, i) => (
          <div key={r.label} className="flex items-center justify-between rounded-lg px-3 py-2 transition-all duration-500"
            style={{ background: r.done ? '#0d2b1a' : '#0f2b4c', border: `1px solid ${r.done ? '#166534' : '#1a4b8a'}`, opacity: tick >= i + 2 ? 1 : 0 }}>
            <div className="flex items-center gap-2">
              <span style={{ color: r.color }}>{r.icon}</span>
              <span className="text-xs text-white">{r.label}</span>
            </div>
            {r.done && <CheckCircle className="w-3.5 h-3.5 text-green-400" />}
          </div>
        ))}
      </div>
      {tick >= 8 && (
        <div className="rounded-lg p-2" style={{ background: '#061324', border: '1px solid #1a4b8a' }}>
          <p style={{ fontSize: 9, color: '#93c5fd', fontFamily: 'monospace' }}>=SUMIFS(Net_Pay, Department, "Finance") → PKR 186,987</p>
          <p style={{ fontSize: 9, color: '#86efac', fontFamily: 'monospace' }}>=VLOOKUP("EMP003", A:E, 5, FALSE) → PKR 155,602</p>
        </div>
      )}
    </div>
  );
}

function SceneMyWork({ tick }: { tick: number }) {
  const records = [
    { module: 'Payroll', title: 'Ahmed Khan — Jan 2025', amount: 'Net: PKR 101,385', status: 'PENDING', color: '#10b981' },
    { module: 'Accounts Payable', title: 'INV-002 — XYZ Services', amount: 'PKR 620,000', status: 'OVERDUE', color: '#f97316' },
    { module: 'Accounts Receivable', title: 'AR-002 — Company Beta', amount: 'PKR 300,000', status: 'OVERDUE', color: '#8b5cf6' },
    { module: 'Reconciliation', title: 'Jan 2025 Bank Recon', amount: 'Variance: PKR 35,000', status: 'PENDING_ITEMS', color: '#14b8a6' },
    { module: 'Timesheets', title: 'Jan timesheet batch', amount: '4 employees', status: 'SUCCESS', color: '#3b82f6' },
  ];
  return (
    <div className="h-full flex flex-col gap-3">
      {tick >= 1 && (
        <div className="flex items-center gap-2 rounded-lg px-3 py-2" style={{ background: '#0d3320', border: '1px solid #166534' }}>
          <Database className="w-4 h-4 text-green-400" />
          <p className="text-xs font-semibold text-white">All records saved to PostgreSQL — permanent, never lost</p>
        </div>
      )}
      <div className="flex-1 space-y-1.5">
        {records.map((r, i) => (
          <div key={i} className="flex items-center gap-3 rounded-lg px-3 py-2 transition-all duration-500"
            style={{ background: '#0f2b4c', border: '1px solid #1a4b8a', opacity: tick >= i + 2 ? 1 : 0, transform: tick >= i + 2 ? 'translateX(0)' : 'translateX(10px)' }}>
            <div className="rounded-lg p-1.5" style={{ background: '#153d70' }}>
              <div className="w-3 h-3 rounded-full" style={{ background: r.color }} />
            </div>
            <div className="flex-1 min-w-0">
              <p style={{ fontSize: 11, color: 'white', fontWeight: 600 }}>{r.title}</p>
              <p style={{ fontSize: 9, color: '#7593c3' }}>{r.module} · {r.amount}</p>
            </div>
            <span style={{ fontSize: 8, padding: '1px 5px', borderRadius: 3, fontWeight: 700,
              background: r.status === 'SUCCESS' ? '#0d3320' : r.status === 'OVERDUE' ? '#3d0f0f' : '#3d2700',
              color: r.status === 'SUCCESS' ? '#4ade80' : r.status === 'OVERDUE' ? '#f87171' : '#fbbf24' }}>{r.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function SceneDone({ tick }: { tick: number }) {
  const items = ['Timesheets', 'Payroll + Salary Slips', 'General Ledger', 'Accounts Payable', 'Accounts Receivable', 'Bank Reconciliation', 'Excel Reports', 'My Work'];
  return (
    <div className="h-full flex flex-col items-center justify-center gap-4">
      <div className={`text-5xl transition-all duration-700 ${tick >= 1 ? 'opacity-100 scale-100' : 'opacity-0 scale-50'}`}>✅</div>
      <div className={`text-center transition-all duration-700 ${tick >= 2 ? 'opacity-100' : 'opacity-0'}`}>
        <p className="text-xl font-black text-white">PayrollOS — Complete</p>
        <p className="text-xs mt-1" style={{ color: '#a3b7d7' }}>All modules integrated · All data in PostgreSQL</p>
      </div>
      <div className="grid grid-cols-2 gap-1.5 w-full max-w-xs">
        {items.map((item, i) => (
          <div key={item} className="flex items-center gap-1.5 rounded px-2 py-1 transition-all duration-400"
            style={{ background: '#0d3320', border: '1px solid #166534', opacity: tick >= i + 3 ? 1 : 0 }}>
            <CheckCircle className="w-3 h-3 text-green-400 flex-shrink-0" />
            <span style={{ fontSize: 10, color: '#86efac' }}>{item}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const SCENE_CONTENT: Record<string, (props: { tick: number }) => React.ReactElement> = {
  welcome: SceneWelcome,
  timesheets: SceneTimesheets,
  payroll: ScenePayroll,
  ledger: SceneLedger,
  ap: SceneAP,
  ar: SceneAR,
  reconciliation: SceneReconciliation,
  reports: SceneReports,
  mywork: SceneMyWork,
  done: SceneDone,
};

// ─── Main Component ────────────────────────────────────────────────────────────
export default function AppTourPage() {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [tick, setTick] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const tickRef = useRef<NodeJS.Timeout | null>(null);
  const scene = SCENES[sceneIdx];

  const stop = useCallback(() => {
    if (tickRef.current) clearInterval(tickRef.current);
    tickRef.current = null;
  }, []);

  const start = useCallback(() => {
    stop();
    tickRef.current = setInterval(() => {
      setTick(t => {
        const next = t + 1;
        if (next >= scene.duration * 2 + 4) {
          setSceneIdx(idx => {
            if (idx < SCENES.length - 1) {
              setTick(0);
              return idx + 1;
            }
            stop();
            setPlaying(false);
            return idx;
          });
          return 0;
        }
        return next;
      });
    }, 500 / speed);
  }, [scene.duration, speed, stop]);

  useEffect(() => {
    if (playing) start(); else stop();
    return stop;
  }, [playing, sceneIdx, speed, start, stop]);

  const goToScene = (idx: number) => {
    stop();
    setSceneIdx(idx);
    setTick(0);
    setPlaying(false);
  };

  const SceneContent = SCENE_CONTENT[scene.id];
  const progress = Math.min(100, (tick / (scene.duration * 2 + 2)) * 100);

  // Narrator: show words progressively
  const words = scene.narrator.split(' ');
  const visibleWords = words.slice(0, Math.max(0, tick * 3));
  const narratorText = visibleWords.join(' ');

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-4 animate-fadeIn">

      {/* Header */}
      <div className="rounded-xl px-5 py-4 flex items-center justify-between" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
        <div>
          <h1 className="text-lg font-bold text-white">App Demo Tour</h1>
          <p className="text-xs" style={{ color: '#7593c3' }}>Interactive walkthrough of every module — plays like a video</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs" style={{ color: '#7593c3' }}>Speed:</span>
          {[1, 1.5, 2].map(s => (
            <button key={s} onClick={() => setSpeed(s)}
              className="text-xs px-2 py-1 rounded"
              style={{ background: speed === s ? '#1a4b8a' : '#153d70', border: '1px solid #476faf', color: speed === s ? '#fff' : '#a3b7d7' }}>
              {s}×
            </button>
          ))}
        </div>
      </div>

      {/* Scene tabs */}
      <div className="flex gap-1 overflow-x-auto pb-1">
        {SCENES.map((s, i) => (
          <button
            key={s.id}
            onClick={() => goToScene(i)}
            className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
            style={{
              background: sceneIdx === i ? '#1a4b8a' : '#0f2b4c',
              border: `1px solid ${sceneIdx === i ? '#476faf' : '#1a4b8a'}`,
              color: sceneIdx === i ? '#fff' : '#a3b7d7',
            }}
          >
            <span>{s.icon}</span>
            <span className="hidden sm:inline">{s.module}</span>
          </button>
        ))}
      </div>

      {/* Main screen */}
      <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid #1a4b8a', background: '#061324' }}>
        {/* Browser chrome */}
        <div className="flex items-center gap-2 px-4 py-2.5" style={{ background: '#0f2b4c', borderBottom: '1px solid #1a4b8a' }}>
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <div className="w-3 h-3 rounded-full bg-yellow-500" />
            <div className="w-3 h-3 rounded-full bg-green-500" />
          </div>
          <div className="flex-1 mx-3 rounded px-3 py-0.5 text-xs" style={{ background: '#153d70', color: '#a3b7d7' }}>
            payrollos.vercel.app/{scene.id === 'welcome' ? '' : scene.id}
          </div>
          <span className="text-xs font-semibold" style={{ color: '#a3b7d7' }}>Scene {sceneIdx + 1} / {SCENES.length}</span>
        </div>

        {/* Scene title bar */}
        <div className="flex items-center gap-2 px-4 py-2" style={{ background: '#0a1f38', borderBottom: '1px solid #1a4b8a' }}>
          <span className="text-lg">{scene.icon}</span>
          <span className="font-bold text-white">{scene.module}</span>
        </div>

        {/* Content */}
        <div className="p-4" style={{ minHeight: 280 }}>
          <SceneContent tick={tick} />
        </div>

        {/* Progress bar */}
        <div className="px-4 pb-3">
          <div className="rounded-full h-1.5" style={{ background: '#153d70' }}>
            <div className="h-1.5 rounded-full transition-all duration-500" style={{ width: `${progress}%`, background: 'linear-gradient(90deg, #1a4b8a, #476faf)' }} />
          </div>
        </div>
      </div>

      {/* Narrator */}
      <div className="rounded-xl p-4 min-h-16" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
        <p className="text-sm leading-relaxed" style={{ color: '#d1dbeb' }}>
          {narratorText}
          {playing && <span className="animate-pulse">▋</span>}
        </p>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-3">
        <button onClick={() => goToScene(Math.max(0, sceneIdx - 1))} disabled={sceneIdx === 0}
          className="p-2.5 rounded-xl transition-all disabled:opacity-30" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
          <SkipBack className="w-5 h-5 text-white" />
        </button>

        <button onClick={() => { setTick(0); setPlaying(!playing); }}
          className="flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-white transition-all hover:shadow-lg"
          style={{ background: playing ? '#3d0f0f' : 'linear-gradient(135deg, #1a4b8a, #476faf)', border: '1px solid #476faf', minWidth: 130 }}>
          {playing ? <><Pause className="w-5 h-5" /> Pause</> : <><Play className="w-5 h-5" /> {tick > 0 ? 'Continue' : 'Play'}</>}
        </button>

        <button onClick={() => goToScene(Math.min(SCENES.length - 1, sceneIdx + 1))} disabled={sceneIdx === SCENES.length - 1}
          className="p-2.5 rounded-xl transition-all disabled:opacity-30" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
          <SkipForward className="w-5 h-5 text-white" />
        </button>

        <button onClick={() => { setSceneIdx(0); setTick(0); setPlaying(false); }}
          className="p-2.5 rounded-xl transition-all" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
          <RotateCcw className="w-5 h-5 text-white" />
        </button>
      </div>

      {/* Scene list */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {SCENES.map((s, i) => (
          <button key={s.id} onClick={() => goToScene(i)}
            className="flex flex-col items-center gap-1 rounded-xl p-3 text-center transition-all hover:scale-105"
            style={{ background: sceneIdx === i ? '#1a4b8a' : '#0f2b4c', border: `1px solid ${sceneIdx === i ? '#476faf' : '#1a4b8a'}` }}>
            <span className="text-xl">{s.icon}</span>
            <span className="text-xs font-medium" style={{ color: sceneIdx === i ? '#fff' : '#a3b7d7' }}>{s.module}</span>
            <span className="text-[9px]" style={{ color: '#7593c3' }}>{s.duration}s</span>
          </button>
        ))}
      </div>
    </div>
  );
}
