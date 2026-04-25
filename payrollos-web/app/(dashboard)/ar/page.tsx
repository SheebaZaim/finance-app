'use client';

import { useEffect, useState } from 'react';
import ModulePage from '@/components/ModulePage';
import { Shield, BookOpen, Database } from 'lucide-react';
import { useCurrency } from '@/lib/currency';

interface LedgerEntry {
  id: string;
  date: string;
  description: string;
  account: string;
  debit: number;
  credit: number;
}

interface ARRecord {
  id: string;
  invoiceNo: string;
  client: string;
  amount: number;
  amountReceived: number;
  status: string;
  createdAt: string;
}


function ARSavedInvoices() {
  const [records, setRecords] = useState<ARRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const { format } = useCurrency();

  useEffect(() => {
    fetch('/api/work-history')
      .then(r => r.json())
      .then(data => setRecords((data.arInvoices || []).slice(0, 10)))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="rounded-xl p-5 mb-2 text-center text-sm" style={{ background: '#0f1a2e', border: '1px solid #1a3060', color: '#7593c3' }}>
      Loading saved invoices…
    </div>
  );

  if (error || records.length === 0) return (
    <div className="rounded-xl p-4 mb-2 flex items-center gap-3" style={{ background: '#0f1a2e', border: '1px solid #1a3060' }}>
      <Database className="w-4 h-4 flex-shrink-0" style={{ color: '#7593c3' }} />
      <p className="text-sm" style={{ color: '#7593c3' }}>
        {error ? 'Could not load saved invoices.' : 'No AR invoices saved yet — upload a CSV below to process and save them.'}
      </p>
    </div>
  );

  const totalAmt = records.reduce((s, r) => s + Number(r.amount), 0);
  const totalReceived = records.reduce((s, r) => s + Number(r.amountReceived), 0);
  const outstanding = totalAmt - totalReceived;

  return (
    <div className="rounded-xl p-5 mb-2" style={{ background: '#0f1a2e', border: '1px solid #1a3060' }}>
      <div className="flex items-center gap-2 mb-4">
        <Database className="w-4 h-4" style={{ color: '#818cf8' }} />
        <h3 className="text-sm font-semibold text-white">Saved AR Invoices — From Database</h3>
        <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: '#1a2a5c', color: '#93c5fd' }}>{records.length} records</span>
      </div>
      <div className="grid grid-cols-3 gap-3 mb-4">
        {[
          { label: 'Total Invoiced', value: totalAmt, color: '#818cf8' },
          { label: 'Total Collected', value: totalReceived, color: '#10b981' },
          { label: 'Outstanding', value: outstanding, color: outstanding > 0 ? '#f59e0b' : '#10b981' },
        ].map(c => (
          <div key={c.label} className="rounded-lg p-3 text-center" style={{ background: '#060d1e', border: '1px solid #1a3060' }}>
            <p className="text-xs mb-1" style={{ color: '#93a8d7' }}>{c.label}</p>
            <p className="text-sm font-bold" style={{ color: c.color }}>{format(c.value)}</p>
          </div>
        ))}
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
        <thead>
          <tr style={{ borderBottom: '1px solid #1a3060' }}>
            {['Invoice', 'Client', 'Amount', 'Received', 'Status'].map(h => (
              <th key={h} style={{ padding: '6px 8px', textAlign: 'left', color: '#93a8d7', fontWeight: 600 }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {records.map(r => (
            <tr key={r.id} style={{ borderBottom: '1px solid #060d1e' }}>
              <td style={{ padding: '6px 8px', color: '#7593c3' }}>{r.invoiceNo}</td>
              <td style={{ padding: '6px 8px', color: 'white' }}>{r.client}</td>
              <td style={{ padding: '6px 8px', color: '#818cf8' }}>{format(r.amount)}</td>
              <td style={{ padding: '6px 8px', color: '#10b981' }}>{format(r.amountReceived)}</td>
              <td style={{ padding: '6px 8px' }}>
                <span style={{
                  padding: '2px 6px', borderRadius: 4, fontSize: 10, fontWeight: 600,
                  background: r.status === 'OVERDUE' ? '#3d0f0f' : r.status === 'COLLECTED' ? '#0d3320' : '#1e2a00',
                  color: r.status === 'OVERDUE' ? '#f87171' : r.status === 'COLLECTED' ? '#4ade80' : '#a3e635',
                }}>{r.status}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ARLedgerSummary() {
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const { format } = useCurrency();

  useEffect(() => {
    fetch('/api/ledger')
      .then(r => r.json())
      .then(data => {
        const ar = (data || []).filter((e: LedgerEntry) =>
          e.account?.toLowerCase().includes('receivable') ||
          e.account?.toLowerCase().includes('ar') ||
          e.account?.toLowerCase() === 'ar'
        );
        setEntries(ar);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return null;
  if (entries.length === 0) return (
    <div className="rounded-xl p-4 mb-2 flex items-center gap-3" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
      <BookOpen className="w-4 h-4 flex-shrink-0" style={{ color: '#476faf' }} />
      <p className="text-sm" style={{ color: '#7593c3' }}>
        No Accounts Receivable entries in your ledger yet. Entries with account name containing &ldquo;Receivable&rdquo; will appear here automatically.
      </p>
    </div>
  );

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

export default function ARPage() {
  return (
    <div>
      <ARSavedInvoices />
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
