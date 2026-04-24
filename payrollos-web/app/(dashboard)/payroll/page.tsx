'use client';

import ModulePage from '@/components/ModulePage';
import { DollarSign, Download, FileSpreadsheet } from 'lucide-react';

export default function PayrollPage() {
  return (
    <div>
      {/* Salary Sheet Template Banner */}
      <div className="mx-4 md:mx-6 mt-4 md:mt-6 rounded-xl p-4 flex items-center justify-between gap-4" style={{ background: '#0d3320', border: '1px solid #166534' }}>
        <div className="flex items-center gap-3">
          <div className="rounded-lg p-2" style={{ background: '#166534' }}>
            <FileSpreadsheet className="w-5 h-5 text-green-300" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Salary Sheet Template</p>
            <p className="text-xs" style={{ color: '#86efac' }}>
              Pre-built Excel with live SUMIFS, VLOOKUP, FBR tax formulas and department summary — ready to fill in
            </p>
          </div>
        </div>
        <a
          href="/api/salary-sheet-template"
          download
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold text-white whitespace-nowrap transition-all hover:shadow-lg"
          style={{ background: 'linear-gradient(135deg, #166534, #15803d)', border: '1px solid #22c55e' }}
        >
          <Download className="w-4 h-4" />
          Download Template
        </a>
      </div>

      <ModulePage
        title="Payroll Processing"
        description="Calculate employee salaries with FBR income tax, EOBI deductions, loans, leave without pay — salary slips generated automatically"
        icon={<DollarSign className="w-6 h-6" />}
        color="green"
        moduleType="payroll"
        apiEndpoint="/api/process-payroll"
      />
    </div>
  );
}
