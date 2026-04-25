'use client';

import { useEffect, useState } from 'react';
import ModulePage from '@/components/ModulePage';
import { TrendingUp, BookOpen, Database } from 'lucide-react';
import { useCurrency } from '@/lib/currency';

interface LedgerEntry {
  id: string;
  date: string;
  description: string;
  account: string;
  debit: number;
  credit: number;
}

interface APRecord {
  id: string;
  invoiceNo: string;
  vendor: string;
  amount: number;
  status: string;
  agingBucket: string;
  daysOutstanding: number;
  createdAt: string;
}

function APSavedInvoices() {
  const [records, setRecords] = useState<APRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const { format } = useCurrency();

  const [error, setError] = useState(false);

  useEffect(() => {
    fetch('/api/work-history')
      .then(r => r.json())
      .then(data => setRecords((data.apInvoices || []).slice(0, 10)))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="rounded-xl p-5 mb-2 text-center text-sm" style={{ background: '#1a1000', border: '1px solid #3d2a00', color: '#a37c5a' }}>
      Loading saved invoices…
    </div>
  );

  if (error || records.length === 0) return (
    <div className="rounded-xl p-4 mb-2 flex items-center gap-3" style={{ background: '#1a1000', border: '1px solid #3d2a00' }}>
      <Database className="w-4 h-4 flex-shrink-0" style={{ color: '#a37c5a' }} />
      <p className="text-sm" style={{ color: '#a37c5a' }}>
        {error ? 'Could not load saved invoices.' : 'No AP invoices saved yet — upload a CSV below to process and save them.'}
      </p>
    </div>
  );

  const totalAmt = records.reduce((s, r) => s + Number(r.amount), 0);
  const overdue = records.filter(r => r.status === 'OVERDUE');

  return (
    <div className="rounded-xl p-5 mb-2" style={{ background: '#1a1000', border: '1px solid #3d2a00' }}>
      <div className="flex items-center gap-2 mb-4">
        <Database className="w-4 h-4" style={{ color: '#f97316' }} />
        <h3 className="text-sm font-semibold text-white">Saved AP Invoices — From Database</h3>
        <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: '#3d2a00', color: '#fb923c' }}>{records.length} records</span>
      </div>
      <div className="grid grid-cols-3 gap-3 mb-4">
        {[
          { label: 'Total Value', value: totalAmt, color: '#f97316' },
          { label: 'Overdue Count', value: overdue.length, color: '#ef4444', isCount: true },
          { label: 'Overdue Amount', value: overdue.reduce((s, r) => s + Number(r.amount), 0), color: '#ef4444' },
        ].map(c => (
          <div key={c.label} className="rounded-lg p-3 text-center" style={{ background: '#0a0800', border: '1px solid #3d2a00' }}>
            <p className="text-xs mb-1" style={{ color: '#a37c5a' }}>{c.label}</p>
            <p className="text-sm font-bold" style={{ color: c.color }}>{c.isCount ? c.value : format(c.value as number)}</p>
          </div>
        ))}
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
        <thead>
          <tr style={{ borderBottom: '1px solid #3d2a00' }}>
            {['Invoice', 'Vendor', 'Amount', 'Aging', 'Status'].map(h => (
              <th key={h} style={{ padding: '6px 8px', textAlign: 'left', color: '#a37c5a', fontWeight: 600 }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {records.map(r => (
            <tr key={r.id} style={{ borderBottom: '1px solid #0a0800' }}>
              <td style={{ padding: '6px 8px', color: '#7593c3' }}>{r.invoiceNo}</td>
              <td style={{ padding: '6px 8px', color: 'white' }}>{r.vendor}</td>
              <td style={{ padding: '6px 8px', color: '#f97316' }}>{format(Number(r.amount))}</td>
              <td style={{ padding: '6px 8px', color: '#a37c5a' }}>{r.agingBucket || '—'}</td>
              <td style={{ padding: '6px 8px' }}>
                <span style={{
                  padding: '2px 6px', borderRadius: 4, fontSize: 10, fontWeight: 600,
                  background: r.status === 'OVERDUE' ? '#3d0f0f' : r.status === 'PAID' ? '#0d3320' : '#1e2a00',
                  color: r.status === 'OVERDUE' ? '#f87171' : r.status === 'PAID' ? '#4ade80' : '#a3e635',
                }}>{r.status}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function APLedgerSummary() {
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const { format } = useCurrency();

  useEffect(() => {
    fetch('/api/ledger')
      .then(r => r.json())
      .then(data => {
        const ap = (data || []).filter((e: LedgerEntry) =>
          e.account?.toLowerCase().includes('payable') || e.account?.toLowerCase() === 'ap'
        );
        setEntries(ap);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading || entries.length === 0) return null;

  const totalCredit = entries.reduce((s, e) => s + Number(e.credit), 0);
  const totalDebit = entries.reduce((s, e) => s + Number(e.debit), 0);
  const balance = totalCredit - totalDebit;

  return (
    <div className="rounded-xl p-5 mb-2" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
      <div className="flex items-center gap-2 mb-4">
        <BookOpen className="w-4 h-4" style={{ color: '#476faf' }} />
        <h3 className="text-sm font-semibold text-white">Accounts Payable — From General Ledger</h3>
      </div>
      <div className="grid grid-cols-3 gap-3 mb-4">
        {[
          { label: 'Total Credits (You Owe)', value: totalCredit, color: '#f97316' },
          { label: 'Total Debits (Paid)', value: totalDebit, color: '#10b981' },
          { label: 'Net Balance Outstanding', value: balance, color: balance > 0 ? '#f87171' : '#10b981' },
        ].map(c => (
          <div key={c.label} className="rounded-lg p-3 text-center" style={{ background: '#061324', border: '1px solid #1a4b8a' }}>
            <p className="text-xs mb-1" style={{ color: '#a3b7d7' }}>{c.label}</p>
            <p className="text-sm font-bold" style={{ color: c.color }}>{format(c.value)}</p>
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
              <td style={{ padding: '6px 8px', color: '#3b82f6' }}>{e.debit > 0 ? format(e.debit) : '—'}</td>
              <td style={{ padding: '6px 8px', color: '#f97316' }}>{e.credit > 0 ? format(e.credit) : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {entries.length > 8 && <p className="text-xs mt-2 text-center" style={{ color: '#7593c3' }}>+{entries.length - 8} more entries in General Ledger</p>}
    </div>
  );
}

export default function APPage() {
  return (
    <div>
      <APSavedInvoices />
      <APLedgerSummary />
      <ModulePage
        title="Accounts Payable"
        description="Process vendor invoices, calculate aging, flag overdue/high-value/duplicate invoices"
        icon={<TrendingUp className="w-6 h-6" />}
        color="orange"
        moduleType="ap"
        apiEndpoint="/api/process-ap"
      />
    </div>
  );
}
