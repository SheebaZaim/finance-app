'use client';

import { useState } from 'react';
import { BarChart3, Upload, Calendar, CheckCircle, AlertTriangle, XCircle, ChevronDown, ChevronUp, Download, Database } from 'lucide-react';
import FileUpload from '@/components/FileUpload';
import { UploadedFile } from '@/types';

const fmt = (n: number) => 'PKR ' + Number(n).toLocaleString('en-PK', { minimumFractionDigits: 2 });

interface MatchedItem {
  bankDate: string; bankDesc: string; bankAmount: number;
  ledgerDate: string; ledgerDesc: string; ledgerAccount: string;
  ledgerDebit: number; ledgerCredit: number;
  matchScore: number; status: 'EXACT' | 'NEAR';
}
interface UnmatchedRow { date: string; description: string; amount?: number; debit?: number; credit?: number; account?: string; reason?: string; }

export default function ReconciliationPage() {
  const [file, setFile] = useState<UploadedFile | null>(null);
  const [fromDate, setFromDate] = useState(() => {
    const d = new Date(); d.setDate(1);
    return d.toISOString().split('T')[0];
  });
  const [toDate, setToDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [showMatched, setShowMatched] = useState(false);
  const [showUnmatchedBank, setShowUnmatchedBank] = useState(true);
  const [showUnmatchedLedger, setShowUnmatchedLedger] = useState(true);

  const handleProcess = async () => {
    if (!file) return;
    setLoading(true); setError(null); setResult(null);
    try {
      const res = await fetch('/api/reconcile-ledger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bankData: file.data, fromDate, toDate }),
      });
      if (!res.ok) throw new Error((await res.json()).error || 'Failed');
      setResult(await res.json());
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed');
    } finally {
      setLoading(false);
    }
  };

  const exportCSV = () => {
    if (!result) return;
    const rows = [
      ['Status', 'Bank Date', 'Bank Description', 'Bank Amount', 'Ledger Date', 'Ledger Description', 'Ledger Account', 'Match'],
      ...result.matchedItems.map((m: MatchedItem) => ['MATCHED', m.bankDate, m.bankDesc, m.bankAmount, m.ledgerDate, m.ledgerDesc, m.ledgerAccount, m.status]),
      ...result.unmatchedBank.map((r: UnmatchedRow) => ['UNMATCHED_BANK', r.date, r.description, r.amount, '', '', '', '']),
      ...result.unmatchedLedger.map((r: UnmatchedRow) => ['UNMATCHED_LEDGER', '', '', '', r.date, r.description, r.account, '']),
    ];
    const csv = rows.map(r => r.join(',')).join('\n');
    const a = document.createElement('a');
    a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
    a.download = `Reconciliation_${fromDate}_to_${toDate}.csv`;
    a.click();
  };

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-5 animate-fadeIn">

      {/* Header */}
      <div className="rounded-xl p-5" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
        <div className="flex items-center gap-3 mb-2">
          <div className="rounded-lg p-2" style={{ background: '#1a4b8a' }}>
            <BarChart3 className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Bank Reconciliation</h1>
            <p className="text-sm" style={{ color: '#a3b7d7' }}>
              Upload your bank statement — auto-matched against General Ledger entries for the selected date range
            </p>
          </div>
        </div>
        <div className="mt-3 p-3 rounded-lg text-xs" style={{ background: '#061324', border: '1px solid #1a4b8a' }}>
          <p className="text-green-400 font-medium mb-1">How it works:</p>
          <p style={{ color: '#7593c3' }}>1. Set the date range → 2. Upload your bank statement CSV/Excel → 3. Click Reconcile → the app pulls all General Ledger entries for that period and matches them against your bank rows by amount and description.</p>
        </div>
      </div>

      {/* Date range */}
      <div className="rounded-xl p-5" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
        <div className="flex items-center gap-2 mb-3">
          <Calendar className="w-4 h-4" style={{ color: '#476faf' }} />
          <h3 className="text-sm font-semibold text-white">Ledger Date Range</h3>
          <span className="text-xs" style={{ color: '#7593c3' }}>Ledger entries within this period will be used for matching</span>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <label className="text-xs mb-1 block" style={{ color: '#a3b7d7' }}>From Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={e => setFromDate(e.target.value)}
              className="w-full rounded-lg px-3 py-2 text-sm text-white"
              style={{ background: '#153d70', border: '1px solid #1a4b8a', outline: 'none' }}
            />
          </div>
          <div className="flex-1">
            <label className="text-xs mb-1 block" style={{ color: '#a3b7d7' }}>To Date</label>
            <input
              type="date"
              value={toDate}
              onChange={e => setToDate(e.target.value)}
              className="w-full rounded-lg px-3 py-2 text-sm text-white"
              style={{ background: '#153d70', border: '1px solid #1a4b8a', outline: 'none' }}
            />
          </div>
        </div>
      </div>

      {/* File upload */}
      <div className="rounded-xl p-5" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
        <div className="flex items-center gap-2 mb-3">
          <Upload className="w-4 h-4" style={{ color: '#476faf' }} />
          <h3 className="text-sm font-semibold text-white">Bank Statement</h3>
          <span className="text-xs" style={{ color: '#7593c3' }}>CSV/Excel with columns: date, description, amount (or debit/credit)</span>
        </div>
        <FileUpload onFileUpload={(f) => { setFile(f); setResult(null); }} />
        {file && (
          <button
            onClick={handleProcess}
            disabled={loading}
            className="mt-4 w-full py-3 rounded-xl text-white font-bold text-sm transition-all disabled:opacity-50"
            style={{ background: loading ? '#153d70' : 'linear-gradient(135deg, #0f766e, #14b8a6)', border: '1px solid #14b8a6' }}
          >
            {loading ? '⏳ Reconciling against General Ledger...' : '▶ Reconcile Against General Ledger'}
          </button>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-xl p-4 flex gap-3" style={{ background: '#3d0f0f', border: '1px solid #dc2626' }}>
          <XCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-300">{error}</p>
        </div>
      )}

      {/* Results */}
      {result && (
        <div className="space-y-4">
          {/* Summary KPIs */}
          <div className="rounded-xl p-5" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                {result.status === 'BALANCED' ? <CheckCircle className="w-5 h-5 text-green-400" /> : <AlertTriangle className="w-5 h-5 text-yellow-400" />}
                <h2 className="font-bold text-white">Reconciliation: {result.period}</h2>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs px-3 py-1 rounded-full font-bold" style={{
                  background: result.status === 'BALANCED' ? '#0d3320' : '#3d2700',
                  color: result.status === 'BALANCED' ? '#4ade80' : '#fbbf24',
                  border: `1px solid ${result.status === 'BALANCED' ? '#16a34a' : '#d97706'}`,
                }}>{result.status}</span>
                <button onClick={exportCSV} className="flex items-center gap-1 text-xs px-2 py-1 rounded" style={{ background: '#153d70', border: '1px solid #476faf', color: '#a3b7d7' }}>
                  <Download className="w-3 h-3" />CSV
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Bank Total', value: fmt(result.bankTotal), color: '#3b82f6' },
                { label: 'Ledger Total', value: fmt(result.ledgerTotal), color: '#8b5cf6' },
                { label: 'Variance', value: fmt(Math.abs(result.variance)), color: result.variance === 0 ? '#10b981' : '#ef4444' },
                { label: 'Match Rate', value: result.matchRate + '%', color: result.matchRate >= 90 ? '#10b981' : result.matchRate >= 70 ? '#f59e0b' : '#ef4444' },
              ].map(k => (
                <div key={k.label} className="rounded-lg p-3 text-center" style={{ background: '#061324', border: '1px solid #1a4b8a' }}>
                  <p className="text-xs mb-1" style={{ color: '#7593c3' }}>{k.label}</p>
                  <p className="text-sm font-bold" style={{ color: k.color }}>{k.value}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-3 mt-3">
              {[
                { label: 'Matched', value: result.matched, color: '#10b981' },
                { label: 'Unmatched (Bank)', value: result.unmatchedBank.length, color: '#f97316' },
                { label: 'Unmatched (Ledger)', value: result.unmatchedLedger.length, color: '#8b5cf6' },
              ].map(k => (
                <div key={k.label} className="rounded-lg p-3 text-center" style={{ background: '#061324', border: '1px solid #1a4b8a' }}>
                  <p className="text-xs mb-1" style={{ color: '#7593c3' }}>{k.label}</p>
                  <p className="text-lg font-bold" style={{ color: k.color }}>{k.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Matched items */}
          {result.matchedItems.length > 0 && (
            <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #166534' }}>
              <button onClick={() => setShowMatched(!showMatched)} className="w-full flex items-center justify-between p-4" style={{ background: '#0d3320' }}>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-green-400" />
                  <span className="text-sm font-semibold text-white">Matched Transactions ({result.matchedItems.length})</span>
                </div>
                {showMatched ? <ChevronUp className="w-4 h-4 text-green-400" /> : <ChevronDown className="w-4 h-4 text-green-400" />}
              </button>
              {showMatched && (
                <div className="overflow-x-auto" style={{ maxHeight: 320 }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
                    <thead><tr style={{ background: '#0d3320', position: 'sticky', top: 0 }}>
                      {['Bank Date', 'Bank Description', 'Bank Amt', 'Ledger Date', 'Ledger Description', 'Account', 'Match'].map(h => (
                        <th key={h} style={{ padding: '6px 10px', textAlign: 'left', color: '#86efac', whiteSpace: 'nowrap' }}>{h}</th>
                      ))}
                    </tr></thead>
                    <tbody>
                      {result.matchedItems.map((m: MatchedItem, i: number) => (
                        <tr key={i} style={{ borderTop: '1px solid #166534', background: i % 2 === 0 ? '#061324' : '#091a0e' }}>
                          <td style={{ padding: '5px 10px', color: '#7593c3' }}>{m.bankDate}</td>
                          <td style={{ padding: '5px 10px', color: 'white', maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.bankDesc}</td>
                          <td style={{ padding: '5px 10px', color: '#10b981' }}>{fmt(m.bankAmount)}</td>
                          <td style={{ padding: '5px 10px', color: '#7593c3' }}>{String(m.ledgerDate).split('T')[0]}</td>
                          <td style={{ padding: '5px 10px', color: 'white', maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.ledgerDesc}</td>
                          <td style={{ padding: '5px 10px', color: '#a3b7d7' }}>{m.ledgerAccount}</td>
                          <td style={{ padding: '5px 10px' }}><span style={{ padding: '2px 6px', borderRadius: 4, fontSize: 10, background: m.status === 'EXACT' ? '#0d3320' : '#3d2700', color: m.status === 'EXACT' ? '#4ade80' : '#fbbf24' }}>{m.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Unmatched Bank */}
          {result.unmatchedBank.length > 0 && (
            <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #9a3412' }}>
              <button onClick={() => setShowUnmatchedBank(!showUnmatchedBank)} className="w-full flex items-center justify-between p-4" style={{ background: '#3d1a00' }}>
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-orange-400" />
                  <span className="text-sm font-semibold text-white">In Bank — Not in Ledger ({result.unmatchedBank.length})</span>
                </div>
                {showUnmatchedBank ? <ChevronUp className="w-4 h-4 text-orange-400" /> : <ChevronDown className="w-4 h-4 text-orange-400" />}
              </button>
              {showUnmatchedBank && (
                <div className="overflow-x-auto" style={{ maxHeight: 240 }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
                    <thead><tr style={{ background: '#3d1a00' }}>
                      {['Date', 'Description', 'Amount', 'Reason'].map(h => (
                        <th key={h} style={{ padding: '6px 10px', textAlign: 'left', color: '#fb923c' }}>{h}</th>
                      ))}
                    </tr></thead>
                    <tbody>
                      {result.unmatchedBank.map((r: UnmatchedRow, i: number) => (
                        <tr key={i} style={{ borderTop: '1px solid #9a3412', background: '#1a0800' }}>
                          <td style={{ padding: '5px 10px', color: '#7593c3' }}>{r.date}</td>
                          <td style={{ padding: '5px 10px', color: 'white' }}>{r.description}</td>
                          <td style={{ padding: '5px 10px', color: '#f97316' }}>{r.amount !== undefined ? fmt(r.amount) : '—'}</td>
                          <td style={{ padding: '5px 10px', color: '#a37c5a', fontSize: 10 }}>{r.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Unmatched Ledger */}
          {result.unmatchedLedger.length > 0 && (
            <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #5b21b6' }}>
              <button onClick={() => setShowUnmatchedLedger(!showUnmatchedLedger)} className="w-full flex items-center justify-between p-4" style={{ background: '#2d1a5c' }}>
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4 text-purple-400" />
                  <span className="text-sm font-semibold text-white">In Ledger — Not in Bank ({result.unmatchedLedger.length})</span>
                </div>
                {showUnmatchedLedger ? <ChevronUp className="w-4 h-4 text-purple-400" /> : <ChevronDown className="w-4 h-4 text-purple-400" />}
              </button>
              {showUnmatchedLedger && (
                <div className="overflow-x-auto" style={{ maxHeight: 240 }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
                    <thead><tr style={{ background: '#2d1a5c' }}>
                      {['Date', 'Description', 'Account', 'Debit', 'Credit'].map(h => (
                        <th key={h} style={{ padding: '6px 10px', textAlign: 'left', color: '#c4b5fd' }}>{h}</th>
                      ))}
                    </tr></thead>
                    <tbody>
                      {result.unmatchedLedger.map((r: UnmatchedRow, i: number) => (
                        <tr key={i} style={{ borderTop: '1px solid #5b21b6', background: '#0f0a28' }}>
                          <td style={{ padding: '5px 10px', color: '#7593c3' }}>{String(r.date).split('T')[0]}</td>
                          <td style={{ padding: '5px 10px', color: 'white' }}>{r.description}</td>
                          <td style={{ padding: '5px 10px', color: '#c4b5fd' }}>{r.account}</td>
                          <td style={{ padding: '5px 10px', color: '#3b82f6' }}>{r.debit ? fmt(r.debit) : '—'}</td>
                          <td style={{ padding: '5px 10px', color: '#f97316' }}>{r.credit ? fmt(r.credit) : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Bank statement format guide */}
      {!result && !file && (
        <div className="rounded-xl p-5" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
          <h3 className="text-sm font-semibold text-white mb-3">Bank Statement CSV Format</h3>
          <pre className="text-xs overflow-x-auto p-3 rounded-lg" style={{ background: '#061324', color: '#93c5fd', fontFamily: 'monospace' }}>
{`date,description,amount
2025-01-05,Salary Payment Jan,500000
2025-01-08,Office Rent Q1,120000
2025-01-12,Vendor ABC Invoice INV-001,85000
2025-01-20,Client Beta Payment,300000`}
          </pre>
          <p className="text-xs mt-2" style={{ color: '#7593c3' }}>
            Or use <strong className="text-white">debit/credit</strong> columns instead of amount. The app matches these rows against your General Ledger entries automatically.
          </p>
        </div>
      )}
    </div>
  );
}
