'use client';

import { useState, useEffect } from 'react';
import { History, FileText, DollarSign, TrendingUp, Shield, BarChart3, Calendar, Eye, Trash2, Download } from 'lucide-react';

interface WorkItem {
  id: string;
  module: string;
  type: string;
  title: string;
  amount?: string;
  status: string;
  date: string;
  recordId: string;
}

export default function MyWorkPage() {
  const [items, setItems] = useState<WorkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchWorkHistory();
  }, []);

  const fetchWorkHistory = async () => {
    try {
      const res = await fetch('/api/work-history');
      const data = await res.json();

      const allItems: WorkItem[] = [];

      // Payroll records
      (data.payrolls || []).forEach((p: any) => {
        allItems.push({
          id: p.id, module: 'Payroll', type: 'payroll',
          title: `Payroll — Employee ${p.employeeId} (${p.month}/${p.year})`,
          amount: `Net: PKR ${Number(p.netPay).toLocaleString()}`,
          status: p.status, date: new Date(p.createdAt).toLocaleDateString(),
          recordId: p.id,
        });
      });

      // AP invoices
      (data.apInvoices || []).forEach((i: any) => {
        allItems.push({
          id: i.id, module: 'Accounts Payable', type: 'ap',
          title: `Invoice ${i.invoiceNo} — ${i.vendor}`,
          amount: `PKR ${Number(i.amount).toLocaleString()}`,
          status: i.status, date: new Date(i.createdAt).toLocaleDateString(),
          recordId: i.invoiceNo,
        });
      });

      // AR invoices
      (data.arInvoices || []).forEach((i: any) => {
        allItems.push({
          id: i.id, module: 'Accounts Receivable', type: 'ar',
          title: `Invoice ${i.invoiceNo} — ${i.client}`,
          amount: `PKR ${Number(i.amount).toLocaleString()} (Received: PKR ${Number(i.amountReceived).toLocaleString()})`,
          status: i.status, date: new Date(i.createdAt).toLocaleDateString(),
          recordId: i.invoiceNo,
        });
      });

      // Reconciliations
      (data.reconciliations || []).forEach((r: any) => {
        allItems.push({
          id: r.id, module: 'Reconciliation', type: 'reconciliation',
          title: `${r.period} — ${r.description}`,
          amount: `Variance: PKR ${Number(r.variance).toLocaleString()}`,
          status: r.resolved ? 'MATCHED' : r.status,
          date: new Date(r.createdAt).toLocaleDateString(),
          recordId: r.id,
        });
      });

      // Audit logs
      (data.auditLogs || []).forEach((l: any) => {
        allItems.push({
          id: l.id, module: l.module, type: 'audit',
          title: `${l.action} — ${l.recordId}`,
          status: l.status, date: new Date(l.timestamp).toLocaleDateString(),
          recordId: l.recordId,
        });
      });

      // Sort by date descending
      allItems.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setItems(allItems);
    } catch (err) {
      console.error('Failed to fetch work history:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredItems = filter === 'all' ? items : items.filter(i => i.type === filter);

  const getModuleIcon = (module: string) => {
    if (module === 'Payroll') return <DollarSign className="w-4 h-4" />;
    if (module === 'Accounts Payable') return <TrendingUp className="w-4 h-4" />;
    if (module === 'Accounts Receivable') return <Shield className="w-4 h-4" />;
    if (module === 'Reconciliation') return <BarChart3 className="w-4 h-4" />;
    return <FileText className="w-4 h-4" />;
  };

  const getStatusColor = (status: string) => {
    if (status === 'SUCCESS' || status === 'MATCHED' || status === 'PAID' || status === 'COLLECTED') return 'bg-green-800 text-green-200 border-green-600';
    if (status === 'WARNING' || status === 'PENDING' || status === 'PARTIALLY_PAID') return 'bg-yellow-800 text-yellow-200 border-yellow-600';
    if (status === 'OVERDUE' || status === 'HELD' || status === 'MISMATCH') return 'bg-red-800 text-red-200 border-red-600';
    return 'bg-ink-700 text-ink-200 border-ink-500';
  };

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-5 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center gap-4" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a', borderRadius: '12px', padding: '16px 20px' }}>
        <div className="rounded-lg p-2" style={{ background: '#1a4b8a' }}>
          <History className="w-6 h-6 text-white" />
        </div>
        <div className="flex-1">
          <h1 className="text-xl md:text-2xl font-bold text-white">My Work</h1>
          <p className="text-sm" style={{ color: '#a3b7d7' }}>All your processed records saved in Neon database</p>
        </div>
        <div className="text-sm" style={{ color: '#7593c3' }}>
          {items.length} records
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'all', label: 'All', icon: <History className="w-3.5 h-3.5" /> },
          { key: 'payroll', label: 'Payroll', icon: <DollarSign className="w-3.5 h-3.5" /> },
          { key: 'ap', label: 'AP', icon: <TrendingUp className="w-3.5 h-3.5" /> },
          { key: 'ar', label: 'AR', icon: <Shield className="w-3.5 h-3.5" /> },
          { key: 'reconciliation', label: 'Reconciliation', icon: <BarChart3 className="w-3.5 h-3.5" /> },
        ].map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === f.key
                ? 'bg-ink-600 text-white border border-ink-500'
                : 'bg-ink-800 text-ink-300 border border-ink-700 hover:bg-ink-700'
            }`}
          >
            {f.icon} {f.label}
          </button>
        ))}
      </div>

      {/* Records List */}
      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-ink-400 mx-auto"></div>
          <p className="text-ink-300 mt-3">Loading your work history...</p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="text-center py-12" style={{ background: '#0f2b4c', borderRadius: '12px', border: '1px solid #1a4b8a' }}>
          <History className="w-12 h-12 mx-auto mb-3" style={{ color: '#476faf' }} />
          <p className="text-white font-medium">No records found</p>
          <p className="text-sm mt-1" style={{ color: '#7593c3' }}>Upload and process files to see your work history here</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredItems.map(item => (
            <div
              key={item.id}
              className="flex items-center gap-4 p-4 rounded-xl transition-colors hover:bg-ink-800/50"
              style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}
            >
              <div className="rounded-lg p-2" style={{ background: '#153d70' }}>
                {getModuleIcon(item.module)}
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{item.title}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs" style={{ color: '#7593c3' }}>{item.module}</span>
                  <span className="text-xs" style={{ color: '#476faf' }}>•</span>
                  <span className="text-xs" style={{ color: '#7593c3' }}>{item.date}</span>
                </div>
              </div>

              {item.amount && (
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-medium text-white">{item.amount}</p>
                </div>
              )}

              <span className={`text-xs px-2 py-1 rounded-full border ${getStatusColor(item.status)}`}>
                {item.status}
              </span>

              <button className="p-1.5 hover:bg-ink-700 rounded transition-colors" title="View">
                <Eye className="w-4 h-4 text-ink-300" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
