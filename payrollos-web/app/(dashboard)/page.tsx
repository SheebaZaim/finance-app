'use client';

import Link from 'next/link';
import { Clock, DollarSign, TrendingUp, Shield, FileSpreadsheet, ArrowRight, BarChart3, BookOpen } from 'lucide-react';

const MODULES = [
  {
    href: '/timesheets', title: 'Timesheets',
    description: 'Validate hours, calculate overtime, flag exceptions',
    icon: Clock, iconBg: '#dbeafe', iconColor: '#2563eb', hoverBorder: '#3b82f6', hoverBg: '#eff6ff',
  },
  {
    href: '/payroll', title: 'Payroll & Salary Sheets',
    description: 'Basic → Gross → Net with FBR tax, EOBI, loans, all leave types. Auto salary slips.',
    icon: DollarSign, iconBg: '#d1fae5', iconColor: '#059669', hoverBorder: '#10b981', hoverBg: '#ecfdf5',
  },
  {
    href: '/ledger', title: 'General Ledger',
    description: 'Double-entry bookkeeping — record debits/credits, filter by account, export CSV',
    icon: BookOpen, iconBg: '#fef3c7', iconColor: '#d97706', hoverBorder: '#f59e0b', hoverBg: '#fffbeb',
  },
  {
    href: '/ap', title: 'Accounts Payable',
    description: 'AP aging, vendor payments, duplicate detection',
    icon: TrendingUp, iconBg: '#fed7aa', iconColor: '#ea580c', hoverBorder: '#f97316', hoverBg: '#fff7ed',
  },
  {
    href: '/ar', title: 'Accounts Receivable',
    description: 'Collection tracking, DSO, follow-up emails',
    icon: Shield, iconBg: '#e9d5ff', iconColor: '#7c3aed', hoverBorder: '#8b5cf6', hoverBg: '#f5f3ff',
  },
  {
    href: '/reconciliation', title: 'Reconciliation',
    description: 'Bank vs ledger matching, variance analysis',
    icon: BarChart3, iconBg: '#ccfbf1', iconColor: '#0d9488', hoverBorder: '#14b8a6', hoverBg: '#f0fdfa',
  },
  {
    href: '/reports', title: 'Reports',
    description: 'Excel with Pivot Tables, VLOOKUP, SUMIFS + customize columns',
    icon: FileSpreadsheet, iconBg: '#e0e7ff', iconColor: '#4f46e5', hoverBorder: '#6366f1', hoverBg: '#eef2ff',
  },
];

export default function Dashboard() {
  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      {/* Welcome Banner — Deep Ink Blue */}
      <div className="rounded-2xl overflow-hidden shadow-lg" style={{ background: 'linear-gradient(135deg, #0f2b4c, #1a4b8a)' }}>
        <div className="p-6 md:p-8">
          <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">PayrollOS</h1>
          <p className="text-lg" style={{ color: '#d1dbeb' }}>
            Upload files, customize columns, process payroll — everything saved to your database.
          </p>
          <div className="flex flex-wrap gap-3 mt-5">
            {[
              { label: 'Currency', value: '7 Currencies' },
              { label: 'Leaves', value: 'CL, ML, MatL, Annual' },
              { label: 'Database', value: 'PostgreSQL' },
              { label: 'Columns', value: 'Fully Custom' },
            ].map(item => (
              <div key={item.label} className="rounded-xl px-4 py-2.5" style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)' }}>
                <p className="text-[10px] uppercase tracking-wider" style={{ color: '#a3b7d7' }}>{item.label}</p>
                <p className="font-semibold text-white text-sm">{item.value}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="h-1" style={{ background: 'linear-gradient(90deg, #3b82f6, #10b981, #f97316, #8b5cf6, #14b8a6, #6366f1)' }}></div>
      </div>

      {/* Modules — White Cards on Light Ink Blue */}
      <div>
        <h2 className="text-lg font-bold mb-4" style={{ color: '#0f2b4c' }}>Modules</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {MODULES.map(mod => (
            <Link
              key={mod.href}
              href={mod.href}
              className="group rounded-xl p-5 border transition-all duration-200 hover:shadow-lg hover:-translate-y-1"
              style={{ background: '#ffffff', borderColor: '#d1dbeb' }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = mod.hoverBorder; e.currentTarget.style.background = mod.hoverBg; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#d1dbeb'; e.currentTarget.style.background = '#ffffff'; }}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="rounded-lg p-2.5" style={{ background: mod.iconBg }}>
                  <mod.icon className="w-5 h-5" style={{ color: mod.iconColor }} />
                </div>
                <ArrowRight className="w-5 h-5 transition-all group-hover:translate-x-1" style={{ color: '#a3b7d7' }} />
              </div>
              <h3 className="font-bold text-base" style={{ color: '#0f2b4c' }}>{mod.title}</h3>
              <p className="text-sm mt-1.5 leading-relaxed" style={{ color: '#476faf' }}>{mod.description}</p>
            </Link>
          ))}
        </div>
      </div>

      {/* How It Works — Ink Blue Tinted Card */}
      <div className="rounded-xl p-5" style={{ background: '#d1dbeb', border: '1px solid #a3b7d7' }}>
        <h3 className="font-bold text-base mb-4" style={{ color: '#0f2b4c' }}>How It Works</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { step: '1', title: 'Upload Any File', desc: 'CSV, Excel, PDF, Word, or image' },
            { step: '2', title: 'Customize Columns', desc: 'Add, remove, rename to match your format' },
            { step: '3', title: 'Process & Save', desc: 'Calculations run, saved to PostgreSQL' },
            { step: '4', title: 'Export Reports', desc: 'PDF, Excel, CSV — or view online' },
          ].map(item => (
            <div key={item.step} className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold flex-shrink-0 text-white" style={{ background: '#0f2b4c' }}>
                {item.step}
              </div>
              <div>
                <p className="text-sm font-semibold" style={{ color: '#0f2b4c' }}>{item.title}</p>
                <p className="text-xs mt-0.5" style={{ color: '#476faf' }}>{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Salary Flow — White Card */}
      <div className="bg-white border rounded-xl p-5" style={{ borderColor: '#d1dbeb' }}>
        <h3 className="font-bold text-base mb-4" style={{ color: '#0f2b4c' }}>Salary Flow: Basic → Gross → Net</h3>
        {/* Earnings */}
        <div className="mb-3">
          <p className="text-[10px] uppercase tracking-wider mb-2" style={{ color: '#7593c3' }}>Earnings</p>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="px-3 py-2 rounded-lg font-semibold border" style={{ background: '#e8edf5', color: '#0f2b4c', borderColor: '#a3b7d7' }}>Basic Salary</span>
            <span style={{ color: '#a3b7d7' }}>+</span>
            <span className="px-3 py-2 rounded-lg border" style={{ background: '#f0f4f8', color: '#1a4b8a', borderColor: '#d1dbeb' }}>House Rent</span>
            <span style={{ color: '#a3b7d7' }}>+</span>
            <span className="px-3 py-2 rounded-lg border" style={{ background: '#f0f4f8', color: '#1a4b8a', borderColor: '#d1dbeb' }}>Medical</span>
            <span style={{ color: '#a3b7d7' }}>+</span>
            <span className="px-3 py-2 rounded-lg border" style={{ background: '#f0f4f8', color: '#1a4b8a', borderColor: '#d1dbeb' }}>Conveyance</span>
            <span style={{ color: '#a3b7d7' }}>+</span>
            <span className="px-3 py-2 rounded-lg border" style={{ background: '#f0f4f8', color: '#1a4b8a', borderColor: '#d1dbeb' }}>Overtime</span>
          </div>
        </div>
        {/* Gross */}
        <div className="flex items-center gap-2 mb-3">
          <div className="flex-1 h-px" style={{ background: '#d1dbeb' }}></div>
          <span className="px-4 py-2 rounded-lg font-bold border" style={{ background: '#fef3c7', color: '#92400e', borderColor: '#fbbf24' }}>Gross Salary</span>
          <div className="flex-1 h-px" style={{ background: '#d1dbeb' }}></div>
        </div>
        {/* Deductions */}
        <div className="mb-3">
          <p className="text-[10px] uppercase tracking-wider mb-2" style={{ color: '#7593c3' }}>Deductions</p>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="px-3 py-2 rounded-lg border" style={{ background: '#fee2e2', color: '#991b1b', borderColor: '#fca5a5' }}>EOBI</span>
            <span style={{ color: '#a3b7d7' }}>+</span>
            <span className="px-3 py-2 rounded-lg border" style={{ background: '#fee2e2', color: '#991b1b', borderColor: '#fca5a5' }}>Income Tax</span>
            <span style={{ color: '#a3b7d7' }}>+</span>
            <span className="px-3 py-2 rounded-lg border" style={{ background: '#fee2e2', color: '#991b1b', borderColor: '#fca5a5' }}>Loan</span>
            <span style={{ color: '#a3b7d7' }}>+</span>
            <span className="px-3 py-2 rounded-lg border" style={{ background: '#fee2e2', color: '#991b1b', borderColor: '#fca5a5' }}>Leave Deductions</span>
          </div>
        </div>
        {/* Net */}
        <div className="flex items-center gap-2">
          <div className="flex-1 h-px" style={{ background: '#d1dbeb' }}></div>
          <span className="px-4 py-2 rounded-lg font-bold border" style={{ background: '#d1fae5', color: '#065f46', borderColor: '#6ee7b7' }}>Net Salary</span>
          <div className="flex-1 h-px" style={{ background: '#d1dbeb' }}></div>
        </div>
      </div>
    </div>
  );
}
