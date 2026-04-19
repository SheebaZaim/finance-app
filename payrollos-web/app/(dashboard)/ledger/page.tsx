'use client';

import { useState, useEffect } from 'react';
import { BookOpen, Plus, Trash2, Download, FileSpreadsheet, ArrowUpRight, ArrowDownLeft } from 'lucide-react';

interface LedgerEntry {
  id: string;
  date: string;
  description: string;
  account: string;
  debit: number;
  credit: number;
  reference: string;
}

const SAMPLE_ACCOUNTS = [
  'Cash', 'Bank', 'Salaries Payable', 'EOBI Payable', 'Income Tax Payable',
  'Accounts Receivable', 'Accounts Payable', 'Office Expenses', 'Utilities',
  'Loan Payable', 'Capital', 'Revenue', 'Other Expenses',
];

const EMPTY_ENTRY = (): LedgerEntry => ({
  id: Date.now().toString(),
  date: new Date().toISOString().split('T')[0],
  description: '',
  account: 'Cash',
  debit: 0,
  credit: 0,
  reference: '',
});

export default function LedgerPage() {
  const [entries, setEntries] = useState<LedgerEntry[]>(() => {
    if (typeof window === 'undefined') return [];
    try { return JSON.parse(localStorage.getItem('ledger-entries') || '[]'); } catch { return []; }
  });
  const [showAddRow, setShowAddRow] = useState(false);
  const [newEntry, setNewEntry] = useState<LedgerEntry>(EMPTY_ENTRY());
  const [filterAccount, setFilterAccount] = useState('all');

  const totalDebit = entries.reduce((s, e) => s + e.debit, 0);
  const totalCredit = entries.reduce((s, e) => s + e.credit, 0);
  const balance = totalDebit - totalCredit;

  const filteredEntries = filterAccount === 'all'
    ? entries
    : entries.filter(e => e.account === filterAccount);

  const saveToStorage = (updated: LedgerEntry[]) => {
    localStorage.setItem('ledger-entries', JSON.stringify(updated));
  };

  const addEntry = () => {
    if (!newEntry.description) return;
    const updated = [...entries, { ...newEntry, id: Date.now().toString() }];
    setEntries(updated);
    saveToStorage(updated);
    setNewEntry(EMPTY_ENTRY());
    setShowAddRow(false);
  };

  const deleteEntry = (id: string) => {
    const updated = entries.filter(e => e.id !== id);
    setEntries(updated);
    saveToStorage(updated);
  };

  const exportCSV = () => {
    const header = 'Date,Description,Account,Debit,Credit,Reference\n';
    const rows = entries.map(e =>
      `${e.date},"${e.description}",${e.account},${e.debit},${e.credit},${e.reference}`
    ).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ledger_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const fmt = (n: number) => n > 0 ? `PKR ${n.toLocaleString()}` : '—';

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-5 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center gap-4 rounded-xl p-5" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
        <div className="rounded-lg p-2.5" style={{ background: '#1a4b8a' }}>
          <BookOpen className="w-6 h-6 text-white" />
        </div>
        <div className="flex-1">
          <h1 className="text-xl md:text-2xl font-bold text-white">General Ledger</h1>
          <p className="text-sm mt-0.5" style={{ color: '#a3b7d7' }}>
            Double-entry bookkeeping — record debits, credits, and maintain account balances
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={exportCSV}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all hover:shadow-md"
            style={{ background: '#153d70', border: '1px solid #476faf', color: '#a3b7d7' }}
          >
            <Download className="w-4 h-4" />
            Export
          </button>
          <button
            onClick={() => setShowAddRow(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold text-white transition-all hover:shadow-lg"
            style={{ background: 'linear-gradient(135deg, #1a4b8a, #476faf)', border: '1px solid #476faf' }}
          >
            <Plus className="w-4 h-4" />
            Add Entry
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total Debits', value: `PKR ${totalDebit.toLocaleString()}`, icon: ArrowUpRight, color: '#3b82f6', bg: '#1e3a5f' },
          { label: 'Total Credits', value: `PKR ${totalCredit.toLocaleString()}`, icon: ArrowDownLeft, color: '#f97316', bg: '#3d1f0a' },
          {
            label: balance >= 0 ? 'Debit Balance' : 'Credit Balance',
            value: `PKR ${Math.abs(balance).toLocaleString()}`,
            icon: FileSpreadsheet,
            color: balance >= 0 ? '#10b981' : '#ef4444',
            bg: balance >= 0 ? '#0d3320' : '#3d0f0f',
          },
        ].map(card => (
          <div key={card.label} className="rounded-xl p-4" style={{ background: card.bg, border: '1px solid #1a4b8a' }}>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs uppercase tracking-wider" style={{ color: '#7593c3' }}>{card.label}</p>
              <card.icon className="w-4 h-4" style={{ color: card.color }} />
            </div>
            <p className="text-lg font-bold" style={{ color: card.color }}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* Filter */}
      <div className="flex items-center gap-3 rounded-xl p-4" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
        <p className="text-sm font-medium text-white">Filter by Account:</p>
        <select
          value={filterAccount}
          onChange={e => setFilterAccount(e.target.value)}
          className="rounded-lg px-3 py-1.5 text-sm text-white outline-none"
          style={{ background: '#153d70', border: '1px solid #476faf' }}
        >
          <option value="all">All Accounts</option>
          {SAMPLE_ACCOUNTS.map(a => <option key={a} value={a}>{a}</option>)}
        </select>
        <p className="text-xs ml-auto" style={{ color: '#7593c3' }}>
          {filteredEntries.length} entries
        </p>
      </div>

      {/* Add Entry Form */}
      {showAddRow && (
        <div className="rounded-xl p-5 space-y-4" style={{ background: '#0f2b4c', border: '1px solid #476faf' }}>
          <h3 className="text-sm font-semibold text-white">New Ledger Entry</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {[
              { label: 'Date', field: 'date', type: 'date' },
              { label: 'Reference #', field: 'reference', type: 'text' },
            ].map(f => (
              <div key={f.field}>
                <label className="block text-xs mb-1" style={{ color: '#7593c3' }}>{f.label}</label>
                <input
                  type={f.type}
                  value={(newEntry as any)[f.field]}
                  onChange={e => setNewEntry(prev => ({ ...prev, [f.field]: e.target.value }))}
                  className="w-full rounded-lg px-3 py-2 text-sm text-white outline-none"
                  style={{ background: '#153d70', border: '1px solid #1a4b8a' }}
                />
              </div>
            ))}
            <div>
              <label className="block text-xs mb-1" style={{ color: '#7593c3' }}>Account</label>
              <select
                value={newEntry.account}
                onChange={e => setNewEntry(prev => ({ ...prev, account: e.target.value }))}
                className="w-full rounded-lg px-3 py-2 text-sm text-white outline-none"
                style={{ background: '#153d70', border: '1px solid #1a4b8a' }}
              >
                {SAMPLE_ACCOUNTS.map(a => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <div className="col-span-2 md:col-span-3">
              <label className="block text-xs mb-1" style={{ color: '#7593c3' }}>Description</label>
              <input
                type="text"
                placeholder="e.g. Salary payment for April 2026"
                value={newEntry.description}
                onChange={e => setNewEntry(prev => ({ ...prev, description: e.target.value }))}
                className="w-full rounded-lg px-3 py-2 text-sm text-white outline-none"
                style={{ background: '#153d70', border: '1px solid #1a4b8a' }}
              />
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: '#7593c3' }}>Debit (PKR)</label>
              <input
                type="number"
                min={0}
                value={newEntry.debit || ''}
                onChange={e => setNewEntry(prev => ({ ...prev, debit: Number(e.target.value) }))}
                className="w-full rounded-lg px-3 py-2 text-sm text-white outline-none"
                style={{ background: '#153d70', border: '1px solid #1a4b8a' }}
              />
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: '#7593c3' }}>Credit (PKR)</label>
              <input
                type="number"
                min={0}
                value={newEntry.credit || ''}
                onChange={e => setNewEntry(prev => ({ ...prev, credit: Number(e.target.value) }))}
                className="w-full rounded-lg px-3 py-2 text-sm text-white outline-none"
                style={{ background: '#153d70', border: '1px solid #1a4b8a' }}
              />
            </div>
          </div>
          <div className="flex gap-3 pt-1">
            <button
              onClick={addEntry}
              className="px-5 py-2 rounded-lg text-sm font-bold text-white transition-all"
              style={{ background: 'linear-gradient(135deg, #1a4b8a, #476faf)', border: '1px solid #476faf' }}
            >
              Save Entry
            </button>
            <button
              onClick={() => setShowAddRow(false)}
              className="px-5 py-2 rounded-lg text-sm font-medium transition-all"
              style={{ background: '#153d70', border: '1px solid #1a4b8a', color: '#a3b7d7' }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Ledger Table */}
      <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #1a4b8a' }}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: '#0f2b4c' }}>
                {['Date', 'Reference', 'Description', 'Account', 'Debit', 'Credit', ''].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider" style={{ color: '#a3b7d7' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredEntries.map((entry, i) => (
                <tr
                  key={entry.id}
                  style={{ background: i % 2 === 0 ? '#061324' : '#0a1f38', borderTop: '1px solid #1a4b8a' }}
                >
                  <td className="px-4 py-3 text-white">{entry.date}</td>
                  <td className="px-4 py-3" style={{ color: '#7593c3' }}>{entry.reference || '—'}</td>
                  <td className="px-4 py-3 text-white">{entry.description}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-1 rounded-md text-xs font-medium" style={{ background: '#153d70', color: '#a3b7d7' }}>
                      {entry.account}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold" style={{ color: entry.debit > 0 ? '#3b82f6' : '#476faf' }}>
                    {fmt(entry.debit)}
                  </td>
                  <td className="px-4 py-3 font-semibold" style={{ color: entry.credit > 0 ? '#f97316' : '#476faf' }}>
                    {fmt(entry.credit)}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => deleteEntry(entry.id)}
                      className="p-1.5 rounded-lg transition-all hover:bg-red-900/30"
                      title="Delete entry"
                    >
                      <Trash2 className="w-4 h-4 text-red-400" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr style={{ background: '#0f2b4c', borderTop: '2px solid #476faf' }}>
                <td colSpan={4} className="px-4 py-3 text-sm font-bold text-white">Totals</td>
                <td className="px-4 py-3 font-bold" style={{ color: '#3b82f6' }}>PKR {totalDebit.toLocaleString()}</td>
                <td className="px-4 py-3 font-bold" style={{ color: '#f97316' }}>PKR {totalCredit.toLocaleString()}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {filteredEntries.length === 0 && (
        <div className="text-center py-10">
          <p className="text-white font-medium">No entries found</p>
          <p className="text-sm mt-1" style={{ color: '#7593c3' }}>Click "Add Entry" to record your first ledger transaction</p>
        </div>
      )}
    </div>
  );
}
