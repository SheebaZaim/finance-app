'use client';

import { useEffect, useState } from 'react';
import ModulePage from '@/components/ModulePage';
import { Shield, BookOpen } from 'lucide-react';

interface LedgerEntry {
  id: string;
  date: string;
  description: string;
  account: string;
  debit: number;
  credit: number;
}

const fmt = (n: number) => 'PKR ' + Number(n).toLocaleString('en-PK', { minimumFractionDigits: 2 });

function ARLedgerSummary() {
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/ledger')
      .then(r => r.json())
      .then(data => {
        const ar = (data || []).filter((e: LedgerEntry) =>
          e.account?.toLowerCase().includes('receivable') || e.account?.toLowerCase() === 'ar'
        );
        setEntries(ar);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading || entries.length === 0) return null;

  const totalDebit = entries.reduce((s, e) => s + Number(e.debit), 0);
  const totalCredit = entries.reduce((s, e) => s + Number(e.credit), 0);
  const balance = totalDebit - totalCredit;

  return (
    <div className="rounded-xl p-5 mb-2" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
      <div className="flex items-center gap-2 mb-4">
        <BookOpen className="w-4 h-4" style={{ color: '#476faf' }} />
        <h3 className="text-sm font-semibold text-white">Accounts Receivable — From General Ledger</h3>
      </div>
      <div className="grid grid-cols-3 gap-3 mb-4">
        {[
          { label: 'Total Debits (Owed to You)', value: totalDebit, color: '#3b82f6' },
          { label: 'Total Credits (Collected)', value: totalCredit, color: '#10b981' },
          { label: 'Net Balance Outstanding', value: balance, color: balance > 0 ? '#f59e0b' : '#10b981' },
        ].map(c => (
          <div key={c.label} className="rounded-lg p-3 text-center" style={{ background: '#061324', border: '1px solid #1a4b8a' }}>
            <p className="text-xs mb-1" style={{ color: '#a3b7d7' }}>{c.label}</p>
            <p className="text-sm font-bold" style={{ color: c.color }}>{fmt(c.value)}</p>
          </div>
        ))}
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
        <thead>
          <tr style={{ borderBottom: '1px solid #1a4b8a' }}>
            {['Date', 'Description', 'Debit', 'Credit'].map(h => (
              <th key={h} style={{ padding: '6px 8px', textAlign: 'left', color: '#a3b7d7', fontWeight: 600 }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {entries.slice(0, 8).map(e => (
            <tr key={e.id} style={{ borderBottom: '1px solid #061324' }}>
              <td style={{ padding: '6px 8px', color: '#7593c3' }}>{e.date?.split('T')[0] || e.date}</td>
              <td style={{ padding: '6px 8px', color: 'white' }}>{e.description}</td>
              <td style={{ padding: '6px 8px', color: '#3b82f6' }}>{e.debit > 0 ? fmt(e.debit) : '—'}</td>
              <td style={{ padding: '6px 8px', color: '#f97316' }}>{e.credit > 0 ? fmt(e.credit) : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {entries.length > 8 && <p className="text-xs mt-2 text-center" style={{ color: '#7593c3' }}>+{entries.length - 8} more entries in General Ledger</p>}
    </div>
  );
}

export default function ARPage() {
  return (
    <div>
      <ARLedgerSummary />
      <ModulePage
        title="Accounts Receivable"
        description="Track client invoices, calculate collection rate, DSO, and generate follow-up reminders"
        icon={<Shield className="w-6 h-6" />}
        color="purple"
        moduleType="ar"
        apiEndpoint="/api/process-ar"
      />
    </div>
  );
}
