'use client';

import { useState } from 'react';
import {
  CheckCircle, AlertTriangle, XCircle, ChevronDown, ChevronUp,
  Download, Printer, Copy, Clock, Users, DollarSign, TrendingUp, Shield, BarChart3, FileText, Mail, X
} from 'lucide-react';
import { generatePDF, downloadPDF, printPDF } from '@/lib/pdfGenerator';
import { exportToCSV, exportToJSON } from '@/lib/exportUtils';
import autoTable from 'jspdf-autotable';
import jsPDF from 'jspdf';

type ModuleType = 'timesheet' | 'payroll' | 'ap' | 'ar' | 'reconciliation';

interface ReportDisplayProps {
  type: ModuleType;
  result: Record<string, unknown>;
}

interface GmailModal {
  invoiceNo: string;
  client: string;
  amount: string;
  outstanding: string;
}

export default function ReportDisplay({ type, result }: ReportDisplayProps) {
  const [expanded, setExpanded] = useState(false);
  const [gmailModal, setGmailModal] = useState<GmailModal | null>(null);
  const [recipientEmail, setRecipientEmail] = useState('');

  const statusIcon = (status: string) => {
    if (status === 'SUCCESS') return <CheckCircle className="w-5 h-5 text-green-400" />;
    if (status === 'WARNING') return <AlertTriangle className="w-5 h-5 text-yellow-400" />;
    return <XCircle className="w-5 h-5 text-red-400" />;
  };

  const moduleConfig = {
    timesheet: { icon: <Clock className="w-6 h-6" />, iconBg: '#1e3a5f', title: 'Timesheet Processing' },
    payroll: { icon: <DollarSign className="w-6 h-6" />, iconBg: '#0d3320', title: 'Payroll Processing' },
    ap: { icon: <TrendingUp className="w-6 h-6" />, iconBg: '#3d1a00', title: 'Accounts Payable' },
    ar: { icon: <Shield className="w-6 h-6" />, iconBg: '#2d1a5c', title: 'Accounts Receivable' },
    reconciliation: { icon: <BarChart3 className="w-6 h-6" />, iconBg: '#0c2f2d', title: 'Reconciliation' },
  };

  const config = moduleConfig[type];

  const handleExportPDF = () => {
    const headers = ['Detail', 'Value'];
    const rows: string[][] = [];
    if (type === 'payroll') {
      rows.push(['Pay Period', String(result.payPeriod)]);
      rows.push(['Total Employees', String(result.totalEmployees)]);
      rows.push(['Total Gross', `PKR ${result.totalGross}`]);
      rows.push(['Total Deductions', `PKR ${result.totalDeductions}`]);
      rows.push(['Total Net', `PKR ${result.totalNet}`]);
      if (Array.isArray(result.employees)) {
        for (const emp of result.employees as Record<string, unknown>[]) {
          rows.push([`${emp.name} (${emp.empId})`, `Gross: PKR ${emp.grossPay} | Net: PKR ${emp.netPay}`]);
        }
      }
    } else if (type === 'ap') {
      rows.push(['Total Invoices', String(result.totalInvoices)]);
      rows.push(['Total Outstanding', `PKR ${result.totalOutstanding}`]);
      rows.push(['Overdue', `${result.overdueCount} (PKR ${result.overdueAmount})`]);
      if (Array.isArray(result.invoices)) {
        for (const inv of result.invoices as Record<string, unknown>[]) {
          rows.push([`${inv.invoiceNo} - ${inv.vendor}`, `PKR ${inv.amount} | ${inv.agingBucket} | ${inv.status}`]);
        }
      }
    } else {
      Object.entries(result).forEach(([k, v]) => {
        if (!Array.isArray(v) && typeof v !== 'object') rows.push([k, String(v)]);
      });
    }
    const doc = generatePDF(config.title, headers, rows, [{ label: 'Module', value: config.title }, { label: 'Generated', value: String(result.generatedAt) }]);
    downloadPDF(doc, `${type}_report`);
  };

  const handlePrint = () => {
    const headers = ['Detail', 'Value'];
    const rows: string[][] = [];
    Object.entries(result).forEach(([k, v]) => { if (!Array.isArray(v) && typeof v !== 'object') rows.push([k, String(v)]); });
    const doc = generatePDF(config.title, headers, rows);
    printPDF(doc);
  };

  const handleSalarySlips = () => {
    if (type !== 'payroll' || !Array.isArray(result.employees)) return;
    const employees = result.employees as Record<string, unknown>[];
    const doc = new jsPDF();
    const pw = doc.internal.pageSize.getWidth();

    employees.forEach((emp, idx) => {
      if (idx > 0) doc.addPage();
      const fmt = (n: unknown) => 'PKR ' + Number(n || 0).toLocaleString('en-PK', { minimumFractionDigits: 2 });

      // Header
      doc.setFillColor(30, 64, 175);
      doc.rect(0, 0, pw, 28, 'F');
      doc.setFontSize(16); doc.setTextColor(255, 255, 255);
      doc.text('PayrollOS', pw / 2, 10, { align: 'center' });
      doc.setFontSize(11);
      doc.text('SALARY SLIP', pw / 2, 18, { align: 'center' });
      doc.setFontSize(8);
      doc.text(String(result.payPeriod || new Date().toLocaleString('en-PK', { month: 'long', year: 'numeric' })), pw / 2, 24, { align: 'center' });

      // Employee info
      doc.setTextColor(50, 50, 50); doc.setFontSize(9);
      let y = 34;
      const leftCol = [
        ['Employee ID', String(emp.empId)],
        ['Name', String(emp.name)],
        ['Department', String(emp.department)],
        ['Status', String(emp.status)],
      ];
      leftCol.forEach(([label, val]) => {
        doc.setFont('helvetica', 'bold'); doc.text(label + ':', 14, y);
        doc.setFont('helvetica', 'normal'); doc.text(val, 55, y);
        y += 6;
      });

      y += 2;
      doc.setDrawColor(30, 64, 175); doc.setLineWidth(0.3);
      doc.line(14, y, pw - 14, y); y += 5;

      // Earnings and Deductions side by side
      const earningsRows = [
        ['Basic Salary', fmt(emp.basicSalary)],
        ['House Rent', fmt(emp.houseRent)],
        ['Medical Allowance', fmt(emp.medicalAllow)],
        ['Conveyance', fmt(emp.conveyance)],
        ['Other Allowance', fmt(emp.otherAllowance)],
        ['Overtime Pay', fmt(emp.overtimePay)],
      ];
      const deductionsRows = [
        ['EOBI (Employee)', fmt(emp.eobiEmployee)],
        ['Income Tax', fmt(emp.incomeTax)],
        ['Loan Deduction', fmt(emp.monthlyLoanDeduction)],
        ['Leave Without Pay', fmt(emp.leaveWithoutPay)],
        ['Other Deduction', fmt(emp.otherDeduction)],
      ];

      autoTable(doc, {
        startY: y,
        head: [['Earnings', 'Amount']],
        body: earningsRows,
        theme: 'grid',
        tableWidth: (pw - 28) / 2,
        margin: { left: 14 },
        headStyles: { fillColor: [16, 185, 129], textColor: 255, fontSize: 8, fontStyle: 'bold' },
        bodyStyles: { fontSize: 7.5 },
        styles: { cellPadding: 2.5 },
      });

      autoTable(doc, {
        startY: y,
        head: [['Deductions', 'Amount']],
        body: deductionsRows,
        theme: 'grid',
        tableWidth: (pw - 28) / 2,
        margin: { left: pw / 2 + 1 },
        headStyles: { fillColor: [239, 68, 68], textColor: 255, fontSize: 8, fontStyle: 'bold' },
        bodyStyles: { fontSize: 7.5 },
        styles: { cellPadding: 2.5 },
      });

      const afterY = (doc as any).lastAutoTable.finalY + 6;

      // Net pay summary bar
      doc.setFillColor(30, 64, 175);
      doc.rect(14, afterY, pw - 28, 10, 'F');
      doc.setTextColor(255, 255, 255); doc.setFontSize(10); doc.setFont('helvetica', 'bold');
      doc.text('GROSS PAY: ' + fmt(emp.grossPay), 20, afterY + 7);
      doc.text('NET PAY: ' + fmt(emp.netPay), pw - 20, afterY + 7, { align: 'right' });

      // Footer
      const fy = afterY + 22;
      doc.setTextColor(150, 150, 150); doc.setFontSize(7); doc.setFont('helvetica', 'normal');
      doc.text('This is a computer-generated salary slip and does not require a signature.', pw / 2, fy, { align: 'center' });
      doc.text(`Generated: ${new Date().toLocaleString('en-PK', { timeZone: 'Asia/Karachi' })}`, pw / 2, fy + 5, { align: 'center' });
    });

    doc.save(`Salary_Slips_${result.payPeriod || 'payroll'}_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const handleExportCSV = () => {
    let exportData: Record<string, unknown>[] = [];
    if ((type === 'timesheet' || type === 'payroll') && Array.isArray(result.employees)) exportData = result.employees as Record<string, unknown>[];
    else if ((type === 'ap' || type === 'ar') && Array.isArray(result.invoices)) exportData = result.invoices as Record<string, unknown>[];
    if (exportData.length > 0) exportToCSV(exportData, `${type}_report`);
  };

  // KPI Cards
  const renderKPICards = () => {
    let kpis: { label: string; value: string; color?: string }[] = [];

    if (type === 'timesheet') kpis = [
      { label: 'Employees', value: String(result.totalEmployees) },
      { label: 'Regular Hours', value: String(result.totalRegularHours) },
      { label: 'Overtime Hours', value: String(result.totalOvertimeHours), color: '#f59e0b' },
      { label: 'Gross Payroll', value: `PKR ${Number(result.estimatedGrossPayroll || 0).toLocaleString()}`, color: '#10b981' },
    ];
    else if (type === 'payroll') kpis = [
      { label: 'Employees', value: String(result.totalEmployees) },
      { label: 'Total Gross', value: `PKR ${Number(result.totalGross || 0).toLocaleString()}`, color: '#3b82f6' },
      { label: 'Total Deductions', value: `PKR ${Number(result.totalDeductions || 0).toLocaleString()}`, color: '#f97316' },
      { label: 'Total Net Pay', value: `PKR ${Number(result.totalNet || 0).toLocaleString()}`, color: '#10b981' },
    ];
    else if (type === 'ap') kpis = [
      { label: 'Invoices', value: String(result.totalInvoices) },
      { label: 'Outstanding', value: `PKR ${Number(result.totalOutstanding || 0).toLocaleString()}`, color: '#f97316' },
      { label: 'Overdue Count', value: String(result.overdueCount), color: '#ef4444' },
      { label: 'Overdue Amount', value: `PKR ${Number(result.overdueAmount || 0).toLocaleString()}`, color: '#ef4444' },
    ];
    else if (type === 'ar') kpis = [
      { label: 'Invoices', value: String(result.totalInvoices) },
      { label: 'Collected', value: `PKR ${Number(result.totalCollected || 0).toLocaleString()}`, color: '#10b981' },
      { label: 'Collection Rate', value: `${result.collectionRate}%`, color: Number(result.collectionRate) >= 80 ? '#10b981' : '#f97316' },
      { label: 'DSO', value: `${result.dsoDays} days` },
    ];
    else if (type === 'reconciliation') kpis = [
      { label: 'Bank Balance', value: `PKR ${Number(result.bankBalance || 0).toLocaleString()}`, color: '#3b82f6' },
      { label: 'Book Balance', value: `PKR ${Number(result.bookBalance || 0).toLocaleString()}`, color: '#8b5cf6' },
      { label: 'Variance', value: `PKR ${Number(result.variance || 0).toLocaleString()}`, color: Number(result.variance) === 0 ? '#10b981' : '#ef4444' },
      { label: 'Status', value: String(result.reconciliationStatus), color: result.reconciliationStatus === 'BALANCED' ? '#10b981' : '#f59e0b' },
    ];

    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpis.map((kpi, idx) => (
          <div key={idx} className="rounded-xl p-4" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
            <p className="text-xs uppercase tracking-wider mb-1" style={{ color: '#7593c3' }}>{kpi.label}</p>
            <p className="text-lg font-bold" style={{ color: kpi.color || '#ffffff' }}>{kpi.value}</p>
          </div>
        ))}
      </div>
    );
  };

  const renderExceptions = () => {
    const exceptions = (result.exceptions as Array<{ type: string; message: string; severity: string }>) || [];
    if (exceptions.length === 0) return null;
    return (
      <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #1a4b8a' }}>
        <div className="px-4 py-3 flex items-center gap-2" style={{ background: '#3d2700', borderBottom: '1px solid #1a4b8a' }}>
          <AlertTriangle className="w-5 h-5 text-yellow-400" />
          <h3 className="font-semibold text-yellow-300">Exceptions ({exceptions.length})</h3>
        </div>
        <div className="divide-y max-h-64 overflow-y-auto">
          {exceptions.map((ex, idx) => (
            <div key={idx} className="px-4 py-3 flex items-start gap-3" style={{ background: ex.severity === 'error' ? '#3d0f0f' : '#1e1a00' }}>
              {ex.severity === 'error'
                ? <XCircle className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
                : <AlertTriangle className="w-4 h-4 text-yellow-400 mt-0.5 flex-shrink-0" />}
              <div>
                <span className="text-xs font-medium uppercase" style={{ color: '#7593c3' }}>{ex.type}</span>
                <p className="text-sm text-white mt-0.5">{ex.message}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderDetailTable = () => {
    let headers: string[] = [];
    let rows: Record<string, unknown>[] = [];

    if (type === 'timesheet' && Array.isArray(result.employees)) {
      headers = ['Emp ID', 'Name', 'Department', 'Regular Hrs', 'OT Hrs', 'Gross Est.', 'Status'];
      rows = (result.employees as Record<string, unknown>[]).map(e => ({
        'Emp ID': e.empId, 'Name': e.name, 'Department': e.department,
        'Regular Hrs': e.regularHours, 'OT Hrs': e.overtimeHours,
        'Gross Est.': `PKR ${Number(e.grossEstimate || 0).toLocaleString()}`, 'Status': e.status,
      }));
    } else if (type === 'payroll' && Array.isArray(result.employees)) {
      headers = ['Emp ID', 'Name', 'Department', 'Gross', 'Deductions', 'Net Pay', 'Status'];
      rows = (result.employees as Record<string, unknown>[]).map(e => ({
        'Emp ID': e.empId, 'Name': e.name, 'Department': e.department,
        'Gross': `PKR ${Number(e.grossPay || 0).toLocaleString()}`,
        'Deductions': `PKR ${Number(e.totalDeductions || 0).toLocaleString()}`,
        'Net Pay': `PKR ${Number(e.netPay || 0).toLocaleString()}`, 'Status': e.status,
      }));
    } else if (type === 'ap' && Array.isArray(result.invoices)) {
      headers = ['Invoice', 'Vendor', 'Amount (PKR)', 'Due Date', 'Days Out', 'Aging', 'Status'];
      rows = (result.invoices as Record<string, unknown>[]).map(i => ({
        'Invoice': i.invoiceNo, 'Vendor': i.vendor,
        'Amount (PKR)': Number(i.amount || 0).toLocaleString(),
        'Due Date': i.dueDate, 'Days Out': i.daysOutstanding,
        'Aging': i.agingBucket, 'Status': i.status,
      }));
    } else if (type === 'ar' && Array.isArray(result.invoices)) {
      const arInvoices = result.invoices as Record<string, unknown>[];
      headers = ['Invoice', 'Client', 'Amount', 'Received', 'Outstanding', 'Days Overdue', 'Status', ''];
      rows = arInvoices.map(i => ({
        'Invoice': i.invoiceNo, 'Client': i.client,
        'Amount': `PKR ${Number(i.amount || 0).toLocaleString()}`,
        'Received': `PKR ${Number(i.amountReceived || 0).toLocaleString()}`,
        'Outstanding': `PKR ${Number(i.amountOutstanding || 0).toLocaleString()}`,
        'Days Overdue': i.daysOverdue, 'Status': i.status,
        '__raw': i,
      }));
    } else if (type === 'reconciliation') {
      const unmatched = [
        ...((result.unmatchedBankItems as string[]) || []).map(s => ({ Type: 'Bank Only', Item: s })),
        ...((result.unmatchedLedgerItems as string[]) || []).map(s => ({ Type: 'Ledger Only', Item: s })),
      ];
      if (unmatched.length > 0) { headers = ['Type', 'Item']; rows = unmatched; }
    }

    if (rows.length === 0) return null;

    return (
      <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #1a4b8a' }}>
        <div className="px-4 py-3 flex items-center justify-between" style={{ background: '#0f2b4c', borderBottom: '1px solid #1a4b8a' }}>
          <h3 className="font-semibold text-white">Detail — {rows.length} records</h3>
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-1 text-sm transition-colors"
            style={{ color: '#a3b7d7' }}
          >
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            {expanded ? 'Collapse' : 'Expand'}
          </button>
        </div>
        {expanded && (
          <div className="overflow-x-auto max-h-96 overflow-y-auto">
            <table className="w-full text-sm">
              <thead style={{ background: '#0f2b4c', position: 'sticky', top: 0 }}>
                <tr>
                  {headers.map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wider whitespace-nowrap" style={{ color: '#a3b7d7' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => (
                  <tr key={idx} style={{ background: idx % 2 === 0 ? '#061324' : '#0a1f38', borderTop: '1px solid #1a4b8a' }}>
                    {headers.map(h => {
                      if (h === '') {
                        const raw = row['__raw'] as Record<string, unknown> | undefined;
                        if (!raw) return <td key="action" />;
                        return (
                          <td key="action" className="px-3 py-2">
                            <button
                              onClick={() => {
                                setGmailModal({
                                  invoiceNo: String(raw.invoiceNo ?? ''),
                                  client: String(raw.client ?? ''),
                                  amount: `PKR ${Number(raw.amount || 0).toLocaleString()}`,
                                  outstanding: `PKR ${Number(raw.amountOutstanding || 0).toLocaleString()}`,
                                });
                                setRecipientEmail('');
                              }}
                              className="flex items-center gap-1 px-2 py-1 rounded text-xs font-medium whitespace-nowrap"
                              style={{ background: '#1a2a5c', border: '1px solid #3b82f6', color: '#93c5fd' }}
                            >
                              <Mail className="w-3 h-3" />
                              Remind
                            </button>
                          </td>
                        );
                      }
                      if (h === '__raw') return null;
                      return (
                        <td key={h} className="px-4 py-2.5 text-white whitespace-nowrap max-w-[200px] truncate">
                          {String(row[h] ?? '')}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4 animate-fadeIn">
      {/* Header */}
      <div className="rounded-xl p-4" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-lg p-2" style={{ background: config.iconBg }}>{config.icon}</div>
            <div>
              <h2 className="font-bold text-white">{config.title}</h2>
              <p className="text-xs" style={{ color: '#7593c3' }}>Generated: {String(result.generatedAt)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {statusIcon(String(result.status))}
            <span className="text-sm font-medium px-3 py-1 rounded-full" style={{
              background: result.status === 'SUCCESS' ? '#0d3320' : result.status === 'WARNING' ? '#3d2700' : '#3d0f0f',
              color: result.status === 'SUCCESS' ? '#4ade80' : result.status === 'WARNING' ? '#fbbf24' : '#f87171',
              border: `1px solid ${result.status === 'SUCCESS' ? '#16a34a' : result.status === 'WARNING' ? '#d97706' : '#dc2626'}`,
            }}>
              {String(result.status)}
            </span>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap gap-2 mt-4 pt-3" style={{ borderTop: '1px solid #1a4b8a' }}>
          {[
            { label: 'PDF', action: handleExportPDF },
            { label: 'Print', action: handlePrint },
            { label: 'CSV', action: handleExportCSV },
            { label: 'JSON', action: () => exportToJSON(result, `${type}_report`) },
          ].map(btn => (
            <button
              key={btn.label}
              onClick={btn.action}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-all hover:shadow-md"
              style={{ background: '#153d70', border: '1px solid #476faf', color: '#a3b7d7' }}
            >
              <Download className="w-3.5 h-3.5" />
              {btn.label}
            </button>
          ))}
          {type === 'payroll' && Array.isArray(result.employees) && (result.employees as unknown[]).length > 0 && (
            <button
              onClick={handleSalarySlips}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all hover:shadow-md"
              style={{ background: 'linear-gradient(135deg, #0d3320, #166534)', border: '1px solid #22c55e', color: '#86efac' }}
            >
              <FileText className="w-3.5 h-3.5" />
              Salary Slips (All)
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      {renderKPICards()}

      {/* Exceptions */}
      {renderExceptions()}

      {/* Detail Table */}
      {renderDetailTable()}

      {/* Gmail Send Modal */}
      {gmailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="rounded-2xl p-6 w-full max-w-md shadow-2xl" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Mail className="w-5 h-5 text-blue-400" />
                <h3 className="font-bold text-white">Send Payment Reminder</h3>
              </div>
              <button onClick={() => setGmailModal(null)} className="p-1 rounded hover:bg-white/10">
                <X className="w-4 h-4" style={{ color: '#a3b7d7' }} />
              </button>
            </div>

            <div className="space-y-3 mb-4 text-sm p-3 rounded-lg" style={{ background: '#061324', border: '1px solid #1a3060' }}>
              <div className="flex justify-between">
                <span style={{ color: '#7593c3' }}>Invoice</span>
                <span className="text-white font-medium">{gmailModal.invoiceNo}</span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: '#7593c3' }}>Client</span>
                <span className="text-white">{gmailModal.client}</span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: '#7593c3' }}>Outstanding</span>
                <span className="font-bold" style={{ color: '#f59e0b' }}>{gmailModal.outstanding}</span>
              </div>
            </div>

            <div className="mb-3">
              <label className="block text-xs font-medium mb-1" style={{ color: '#a3b7d7' }}>Recipient Email *</label>
              <input
                type="email"
                value={recipientEmail}
                onChange={e => setRecipientEmail(e.target.value)}
                placeholder="client@company.com"
                className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none"
                style={{ background: '#061324', border: '1px solid #1a4b8a' }}
              />
            </div>

            <p className="text-xs mb-4" style={{ color: '#7593c3' }}>
              Clicking Send will open a new tab where you authorise PayrollOS to send one email from your Gmail account.
            </p>

            <div className="flex gap-2">
              <button
                onClick={() => setGmailModal(null)}
                className="flex-1 py-2.5 rounded-xl text-sm font-medium"
                style={{ background: '#061324', border: '1px solid #1a4b8a', color: '#a3b7d7' }}
              >
                Cancel
              </button>
              <button
                disabled={!recipientEmail.includes('@')}
                onClick={() => {
                  const subject = `Payment Reminder — Invoice ${gmailModal.invoiceNo}`;
                  const body = `Dear ${gmailModal.client},\n\nThis is a friendly reminder that the following invoice remains outstanding:\n\nInvoice No:   ${gmailModal.invoiceNo}\nTotal Amount: ${gmailModal.amount}\nOutstanding:  ${gmailModal.outstanding}\n\nPlease arrange payment at your earliest convenience.\nIf you have already processed this payment, please disregard this notice.\n\nThank you for your continued business.\n\nBest regards,\nAccounts Receivable Team\n(Sent via PayrollOS)`;
                  const url = `/api/gmail/auth?to=${encodeURIComponent(recipientEmail)}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
                  window.open(url, '_blank', 'width=600,height=700');
                  setGmailModal(null);
                }}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                style={{ background: 'linear-gradient(135deg, #1a4b8a, #2563eb)', color: 'white' }}
              >
                <Mail className="w-4 h-4" />
                Send via Gmail
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
