// ================================================================
// Payrolls Engine — Simple, no database dependency
// Saves results to JSON files in /data directory
// ================================================================

import * as fs from 'fs';
import * as path from 'path';

const DATA_DIR = process.env.VERCEL ? '/tmp/payroll-data' : path.join(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

function readJSON(key: string): any[] {
  const file = path.join(DATA_DIR, `${key}.json`);
  if (!fs.existsSync(file)) return [];
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return []; }
}

function appendJSON(key: string, item: any) {
  const data = readJSON(key);
  data.push(item);
  fs.writeFileSync(path.join(DATA_DIR, `${key}.json`), JSON.stringify(data, null, 2));
}

export function getPKTDate(): string {
  return new Date().toLocaleString('en-PK', { timeZone: 'Asia/Karachi' });
}

function round2(n: number): number { return Math.round(n * 100) / 100; }

// FBR Tax (annual → monthly)
function calcTax(annual: number): number {
  if (annual <= 600000) return 0;
  if (annual <= 1200000) return round2((annual - 600000) * 0.025);
  if (annual <= 2400000) return round2(15000 + (annual - 1200000) * 0.125);
  if (annual <= 3600000) return round2(165000 + (annual - 2400000) * 0.20);
  if (annual <= 6000000) return round2(405000 + (annual - 3600000) * 0.25);
  return round2(1005000 + (annual - 6000000) * 0.325);
}

function calcEOBI(gross: number): number { return Math.min(round2(gross * 0.01), 370); }

// ================================================================
// TIMESHEET
// ================================================================
export async function processTimesheets(data: Record<string, unknown>[]) {
  const employees: any[] = [];
  const exceptions: any[] = [];
  let totalReg = 0, totalOT = 0, totalGross = 0;

  const empMap = new Map<string, { entries: any[]; name: string; dept: string }>();

  for (const row of data) {
    const empId = String(row['emp_id'] || row['Employee ID'] || row['emp_id'] || '').trim();
    const name = String(row['name'] || row['Name'] || 'Unknown').trim();
    const dept = String(row['department'] || row['Department'] || 'Unknown').trim();
    const hours = Number(row['hours_worked'] || row['Hours'] || 0);
    const rate = Number(row['hourly_rate'] || row['Hourly Rate'] || row['HRA'] || 0);

    if (!empId) { exceptions.push({ type: 'MISSING_ID', message: 'Row missing Employee ID', severity: 'error' }); continue; }
    if (isNaN(hours) || hours < 0 || hours > 16) { exceptions.push({ type: 'INVALID_HOURS', message: `${name}: ${hours}hrs invalid`, severity: 'error' }); continue; }

    if (!empMap.has(empId)) empMap.set(empId, { entries: [], name, dept });
    empMap.get(empId)!.entries.push({ _hours: hours, _rate: rate });
  }

  for (const [empId, emp] of empMap) {
    let weeklyHrs = 0;
    const rate = emp.entries.reduce((m, e) => Math.max(m, e._rate), 0);
    for (const e of emp.entries) weeklyHrs += e._hours;

    const regHrs = Math.min(weeklyHrs, 40);
    const otHrs = Math.max(0, weeklyHrs - 40);
    const gross = round2((regHrs * rate) + (otHrs * rate * 1.5));

    totalReg += regHrs; totalOT += otHrs; totalGross += gross;

    const flags: string[] = []; let status = 'APPROVED';
    if (otHrs > 20) { flags.push('OVERTIME_ALERT'); status = 'FLAGGED'; exceptions.push({ type: 'OVERTIME_ALERT', message: `${name}: ${weeklyHrs}hrs/week`, severity: 'warning' }); }
    if (otHrs > 0) flags.push(`OT: ${otHrs}hrs`);

    employees.push({ empId, name: emp.name, department: emp.dept, regularHours: regHrs, overtimeHours: otHrs, hourlyRate: rate, grossEstimate: gross, status, flags });
  }

  appendJSON('timesheets', { processed: employees.length, totalGross, timestamp: getPKTDate() });
  appendJSON('audit', { module: 'TIMESHEET', action: 'PROCESS', employees: employees.length, totalGross, timestamp: getPKTDate() });

  return { status: exceptions.some(e => e.severity === 'error') ? 'WARNING' : 'SUCCESS', totalEmployees: employees.length, totalRegularHours: round2(totalReg), totalOvertimeHours: round2(totalOT), estimatedGrossPayroll: round2(totalGross), employees, exceptions, generatedAt: getPKTDate() };
}

// ================================================================
// PAYROLL
// ================================================================
export async function processPayroll(data: Record<string, unknown>[], payPeriod: string = '') {
  const employees: any[] = [];
  const exceptions: any[] = [];
  let totalGross = 0, totalDed = 0, totalNet = 0, totalEOBI = 0;
  const period = payPeriod || new Date().toLocaleString('en-PK', { month: 'long', year: 'numeric', timeZone: 'Asia/Karachi' });

  for (const row of data) {
    const empId = String(row['emp_id'] || row['Employee ID'] || '').trim();
    const name = String(row['name'] || row['Name'] || 'Unknown').trim();
    const dept = String(row['department'] || row['Department'] || 'Unknown').trim();

    const basic = Number(row['basic_salary'] || row['Basic'] || 0);
    const hra = Number(row['house_rent'] || row['House Rent'] || row['HRA'] || round2(basic * 0.45));
    const med = Number(row['medical'] || row['Medical'] || round2(basic * 0.10));
    const conv = Number(row['conveyance'] || row['Conveyance'] || round2(basic * 0.10));
    const otherAll = Number(row['other_allowance'] || row['Other'] || 0);
    const otPay = Number(row['overtime_pay'] || row['Overtime Pay'] || 0);
    const gross = round2(basic + hra + med + conv + otherAll + otPay);

    const clEnt = Number(row['cl_entitled'] || row['CL'] || 2);
    const clTk = Number(row['cl_taken'] || row['CL Taken'] || 0);
    const clUnpaid = Math.max(0, clTk - clEnt);
    const mlEnt = Number(row['ml_entitled'] || row['ML'] || 2);
    const mlTk = Number(row['ml_taken'] || row['ML Taken'] || 0);
    const mlUnpaid = Math.max(0, mlTk - mlEnt);
    const matlEnt = Number(row['matl_entitled'] || row['Maternity'] || 0);
    const matlTk = Number(row['matl_taken'] || row['Maternity Taken'] || 0);
    const matlUnpaid = Math.max(0, matlTk - matlEnt);
    const annEnt = Number(row['annual_entitled'] || row['Annual'] || 1);
    const annTk = Number(row['annual_taken'] || row['Annual Taken'] || 0);
    const annUnpaid = Math.max(0, annTk - annEnt);

    const unpaidDays = clUnpaid + mlUnpaid + matlUnpaid + annUnpaid;
    const lwp = round2((basic / 30) * unpaidDays);

    // grossPay = all earnings minus leave-without-pay (per payroll spec)
    const grossPay = round2(gross - lwp);

    const eobi = calcEOBI(grossPay);
    const tax = round2(calcTax(grossPay * 12) / 12);
    const loan = Number(row['loan_deduction'] || row['Loan'] || 0);
    const otherDed = Number(row['other_deduction'] || row['Other Deduction'] || 0);
    const totalDeductions = round2(eobi + tax + loan + otherDed);
    const netPay = round2(grossPay - totalDeductions);
    const eobiEmployer = round2(grossPay * 0.05);

    totalGross += grossPay; totalDed += totalDeductions; totalNet += netPay; totalEOBI += eobiEmployer;
    if (netPay < 0) exceptions.push({ type: 'NEGATIVE_NET', message: `${name}: Negative net`, severity: 'error' });

    employees.push({
      empId, name, department: dept, payPeriod: period,
      basicSalary: basic, houseRent: hra, medicalAllow: med, conveyance: conv, otherAllowance: otherAll, overtimePay: otPay, grossPay,
      clEntitled: clEnt, clTaken: clTk, clUnpaid, mlEntitled: mlEnt, mlTaken: mlTk, mlUnpaid,
      matlEntitled: matlEnt, matlTaken: matlTk, matlUnpaid, annualEntitled: annEnt, annualTaken: annTk, annualUnpaid: annUnpaid,
      totalLeaves: clTk + mlTk + matlTk + annTk, leaveWithoutPay: lwp,
      eobiEmployee: eobi, incomeTax: tax, loanBalance: 0, monthlyLoanDeduction: loan, otherDeduction: otherDed,
      totalDeductions, netPay, status: netPay < 0 ? 'HELD' : 'PENDING',
    });
  }

  appendJSON('payroll', { employees: employees.length, totalGross, totalNet, timestamp: getPKTDate() });
  appendJSON('audit', { module: 'PAYROLL', action: 'PROCESS', employees: employees.length, totalGross, totalNet, timestamp: getPKTDate() });

  return { status: exceptions.some(e => e.severity === 'error') ? 'WARNING' : 'SUCCESS', payPeriod: period, totalEmployees: employees.length, totalGross: round2(totalGross), totalDeductions: round2(totalDed), totalNet: round2(totalNet), eobiEmployerLiability: round2(totalEOBI), employees, exceptions, generatedAt: getPKTDate() };
}

// ================================================================
// AP
// ================================================================
export async function processAP(data: Record<string, unknown>[]) {
  const invoices: any[] = [];
  const exceptions: any[] = [];
  const seen = new Set<string>();
  const now = new Date();

  for (const row of data) {
    const invNo = String(row['invoice_no'] || row['Invoice No'] || '').trim();
    const vendor = String(row['vendor'] || row['Vendor'] || 'Unknown').trim();
    const category = String(row['category'] || row['Category'] || 'General').trim();
    const amount = Number(row['amount'] || row['Amount'] || row['amount_pkr'] || 0);
    const issueDate = String(row['issue_date'] || row['Issue Date'] || '').trim();
    const dueDate = String(row['due_date'] || row['Due Date'] || '').trim();
    const poNo = String(row['po_number'] || row['PO'] || '').trim();

    if (!invNo) { exceptions.push({ type: 'MISSING', message: 'Missing invoice number', severity: 'error' }); continue; }

    const flags: string[] = [];
    if (seen.has(invNo)) { flags.push('DUPLICATE'); exceptions.push({ type: 'DUPLICATE', message: `Duplicate: ${invNo}`, severity: 'error' }); }
    seen.add(invNo);
    if (amount > 500000) { flags.push('HIGH_VALUE'); exceptions.push({ type: 'HIGH_VALUE', message: `${invNo}: PKR ${amount.toLocaleString()}`, severity: 'warning' }); }

    let daysOut = 0, aging = 'CURRENT', status = 'PENDING';
    if (dueDate) {
      const due = new Date(dueDate);
      if (!isNaN(due.getTime())) {
        daysOut = Math.max(0, Math.floor((now.getTime() - due.getTime()) / 86400000));
        if (daysOut > 0) status = 'OVERDUE';
        if (daysOut > 90) aging = '90+ days'; else if (daysOut > 60) aging = '60-90 days'; else if (daysOut > 30) aging = '30-60 days'; else aging = 'Current (0-30 days)';
      }
    }

    invoices.push({ invoiceNo: invNo, vendor, category, amount, issueDate, dueDate, daysOutstanding: daysOut, agingBucket: aging, poNumber: poNo, status, flags });
  }

  const agingSummary = { current_0_30: 0, overdue_31_60: 0, overdue_61_90: 0, critical_90_plus: 0 };
  let totalOut = 0, overdueCount = 0, overdueAmt = 0;
  const priority: string[] = [];

  for (const inv of invoices) {
    if (inv.status !== 'PAID') {
      totalOut += inv.amount;
      if (inv.daysOutstanding > 90) agingSummary.critical_90_plus += inv.amount;
      else if (inv.daysOutstanding > 60) agingSummary.overdue_61_90 += inv.amount;
      else if (inv.daysOutstanding > 30) agingSummary.overdue_31_60 += inv.amount;
      else agingSummary.current_0_30 += inv.amount;
      if (inv.status === 'OVERDUE') { overdueCount++; overdueAmt += inv.amount; priority.push(`${inv.invoiceNo} — ${inv.vendor} — PKR ${inv.amount.toLocaleString()} — ${inv.daysOutstanding} days`); }
    }
  }

  appendJSON('ap_invoices', { invoices: invoices.length, totalOutstanding: totalOut, timestamp: getPKTDate() });
  appendJSON('audit', { module: 'AP', action: 'PROCESS', invoices: invoices.length, totalOutstanding: totalOut, timestamp: getPKTDate() });

  return { status: exceptions.some(e => e.severity === 'error') ? 'WARNING' : 'SUCCESS', totalInvoices: invoices.length, totalOutstanding: round2(totalOut), overdueCount, overdueAmount: round2(overdueAmt), invoices, agingSummary, paymentPriority: priority, exceptions, generatedAt: getPKTDate() };
}

// ================================================================
// AR
// ================================================================
export async function processAR(data: Record<string, unknown>[]) {
  const invoices: any[] = [];
  const followUps: string[] = [];
  const exceptions: any[] = [];
  const now = new Date();
  let totalIssued = 0, totalCollected = 0, totalOut = 0, overdueAccts = 0, badDebt = 0;

  for (const row of data) {
    const invNo = String(row['invoice_no'] || row['Invoice No'] || '').trim();
    const client = String(row['client'] || row['Client'] || 'Unknown').trim();
    const amount = Number(row['amount'] || row['Amount'] || 0);
    const received = Number(row['amount_received_pkr'] || row['Received'] || row['amount_received'] || 0);
    const issueDate = String(row['issue_date'] || row['Issue Date'] || '').trim();
    const dueDate = String(row['due_date'] || row['Due Date'] || '').trim();

    const outstanding = round2(amount - received);
    let daysOver = 0, status = 'ISSUED';
    const flags: string[] = [];

    if (received > 0 && received < amount) status = 'PARTIALLY_PAID';
    else if (received >= amount && amount > 0) status = 'COLLECTED';

    if (dueDate && outstanding > 0) {
      const due = new Date(dueDate);
      if (!isNaN(due.getTime())) {
        daysOver = Math.max(0, Math.floor((now.getTime() - due.getTime()) / 86400000));
        if (daysOver > 0) { status = 'OVERDUE'; overdueAccts++; }
        if (daysOver > 90) { flags.push('BAD_DEBT_RISK'); badDebt++; }
      }
    }

    totalIssued += amount; totalCollected += received; totalOut += outstanding;

    if (status === 'OVERDUE' && daysOver > 30) followUps.push(`Subject: Payment Reminder — Invoice ${invNo}\n\nDear ${client},\n\nInvoice ${invNo} for PKR ${outstanding.toLocaleString()} was due on ${dueDate} (${daysOver} days overdue). Please arrange payment.\n\nRegards,\nAccounts Department`);

    invoices.push({ invoiceNo: invNo, client, amount, amountReceived: received, amountOutstanding: outstanding, issueDate, dueDate, daysOverdue: daysOver, status, flags });
  }

  appendJSON('ar_invoices', { invoices: invoices.length, totalCollected, totalOutstanding: totalOut, timestamp: getPKTDate() });
  appendJSON('audit', { module: 'AR', action: 'PROCESS', invoices: invoices.length, totalOutstanding: totalOut, timestamp: getPKTDate() });

  return { status: exceptions.some(e => e.severity === 'error') ? 'WARNING' : 'SUCCESS', totalInvoices: invoices.length, totalOutstanding: round2(totalOut), totalCollected: round2(totalCollected), collectionRate: totalIssued > 0 ? round2((totalCollected / totalIssued) * 100) : 0, dsoDays: totalIssued > 0 ? round2((totalOut / totalIssued) * 30) : 0, overdueAccounts: overdueAccts, badDebtRisk: badDebt, invoices, followUpMessages: followUps, exceptions, generatedAt: getPKTDate() };
}

// ================================================================
// RECONCILIATION
// ================================================================
export async function processReconciliation(data: Record<string, unknown>[]) {
  const unmatchedBank: string[] = [];
  const unmatchedLedger: string[] = [];
  const exceptions: any[] = [];
  let matched = 0, bankBal = 0, bookBal = 0;

  for (const row of data) {
    const bankAmt = Number(row['bank_amount'] || row['Bank Amount'] || 0);
    const bookAmt = Number(row['book_amount'] || row['Book Amount'] || row['Ledger Amount'] || 0);
    const desc = String(row['description'] || row['Description'] || '').trim();

    bankBal += bankAmt; bookBal += bookAmt;
    if (bankAmt === 0 && bookAmt === 0) continue;

    if (bankAmt === bookAmt && bankAmt !== 0) matched++;
    else if (bankAmt !== 0 && bookAmt === 0) { unmatchedBank.push(`${desc}: PKR ${bankAmt.toLocaleString()}`); exceptions.push({ type: 'UNMATCHED_BANK', message: `${desc}: PKR ${bankAmt.toLocaleString()}`, severity: 'warning' }); }
    else if (bankAmt === 0 && bookAmt !== 0) { unmatchedLedger.push(`${desc}: PKR ${bookAmt.toLocaleString()}`); exceptions.push({ type: 'UNMATCHED_LEDGER', message: `${desc}: PKR ${bookAmt.toLocaleString()}`, severity: 'warning' }); }
    else if (bankAmt !== bookAmt) { exceptions.push({ type: 'AMOUNT_MISMATCH', message: `${desc}: Bank PKR ${bankAmt.toLocaleString()} vs Book PKR ${bookAmt.toLocaleString()}`, severity: 'error' }); }
  }

  const variance = round2(bankBal - bookBal);
  const reconStatus = variance === 0 && unmatchedBank.length === 0 && unmatchedLedger.length === 0 ? 'MATCHED' : 'UNMATCHED';

  appendJSON('reconciliation', { bankBalance: bankBal, bookBalance: bookBal, variance, status: reconStatus, timestamp: getPKTDate() });
  appendJSON('audit', { module: 'RECONCILIATION', action: 'PROCESS', variance, status: reconStatus, timestamp: getPKTDate() });

  return { status: exceptions.some(e => e.severity === 'error') ? 'WARNING' : 'SUCCESS', period: new Date().toLocaleString('en-PK', { month: 'long', year: 'numeric' }), bankBalance: round2(bankBal), bookBalance: round2(bookBal), variance, reconciliationStatus: reconStatus, matchedTransactions: matched, unmatchedBankItems: unmatchedBank, unmatchedLedgerItems: unmatchedLedger, exceptions, generatedAt: getPKTDate() };
}
