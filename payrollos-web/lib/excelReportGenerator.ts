import * as XLSX from 'xlsx';

export type ReportType =
  | 'timesheet_summary'
  | 'payroll_register'
  | 'ap_aging'
  | 'ar_collection'
  | 'reconciliation'
  | 'financial_snapshot'
  | 'department_wise'
  | 'monthly_summary';

export function generateTimesheetReport(data: Record<string, unknown>[]): string {
  const wb = XLSX.utils.book_new();

  // Raw Data Sheet
  const wsRaw = XLSX.utils.json_to_sheet(data);
  XLSX.utils.book_append_sheet(wb, wsRaw, 'Timesheet Data');

  // Summary Sheet
  const summaryData = [
    { Metric: 'Total Employees', Value: data.length },
    { Metric: 'Total Hours Worked', Value: data.reduce((sum, r) => sum + (Number(r['hours_worked']) || Number(r['Hours Worked']) || 0), 0) },
    { Metric: 'Report Generated', Value: new Date().toLocaleString('en-PK', { timeZone: 'Asia/Karachi' }) },
  ];
  const wsSummary = XLSX.utils.json_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');

  return writeExcel(wb, 'Timesheet_Report');
}

export function generatePayrollRegister(data: Record<string, unknown>[]): string {
  const wb = XLSX.utils.book_new();

  // Payroll Data Sheet with formulas
  const headers = Object.keys(data[0] || {});
  const rows = data.map(row => {
    const newRow: Record<string, unknown> = {};
    headers.forEach(h => {
      newRow[h] = row[h];
    });
    return newRow;
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Payroll Register');

  // VLOOKUP Sheet
  const vlookupData = data.map(row => ({
    emp_id: row['emp_id'] || row['Emp ID'] || row['Employee ID'],
    name: row['name'] || row['Name'] || row['Employee Name'],
    department: row['department'] || row['Department'] || row['Dept'],
    gross: row['gross_pay'] || row['Gross Pay'] || row['gross'] || 0,
  }));

  const wsLookup = XLSX.utils.json_to_sheet(vlookupData);
  XLSX.utils.book_append_sheet(wb, wsLookup, 'Employee Lookup');

  // Add VLOOKUP formula example
  const formulaRow = {
    A: 'VLOOKUP Example',
    B: 'Enter Employee ID:',
    C: 'D2',
    D: '',
    E: '',
    F: `=VLOOKUP(C2,'Employee Lookup'!A:D,4,FALSE)`,
    G: 'Lookup Gross Pay by Employee ID',
  };
  XLSX.utils.sheet_add_aoa(wsLookup, [Object.values(formulaRow)], { origin: -1 });

  // Pivot-ready data
  const pivotData = data.map(row => ({
    Department: row['department'] || row['Department'] || 'Unknown',
    Employee: row['name'] || row['Name'] || 'Unknown',
    Basic_Salary: Number(row['basic_salary'] || row['Basic Salary'] || 0),
    Gross_Pay: Number(row['gross_pay'] || row['Gross Pay'] || row['gross'] || 0),
    Net_Pay: Number(row['net_pay'] || row['Net Pay'] || row['net'] || 0),
    Deductions: Number(row['total_deductions'] || row['Total Deductions'] || 0),
  }));

  const wsPivot = XLSX.utils.json_to_sheet(pivotData);
  XLSX.utils.book_append_sheet(wb, wsPivot, 'Pivot Ready Data');

  // Add SUMIFS instruction
  const instructions = [
    { A: 'Excel Formulas Reference', B: '', C: '' },
    { A: 'Formula', B: 'Description', C: 'Formula' },
    { A: 'OT Calculation', B: '=MAX(0, hours-40) * rate * 1.5', C: '' },
    { A: 'Net Pay', B: '=gross - eobi - income_tax - loan - lwp', C: '' },
    { A: 'EOBI Deduction', B: '=MIN(gross * 0.01, 370)', C: '' },
    { A: 'Department Total', B: '=SUMIFS(Net_Pay, Department, "Operations")', C: '' },
    { A: 'Avg Salary by Dept', B: '=AVERAGEIF(Department, "HR", Gross_Pay)', C: '' },
    { A: 'Count by Dept', B: '=COUNTIF(Department, "IT")', C: '' },
  ];

  const wsFormulas = XLSX.utils.json_to_sheet(instructions);
  XLSX.utils.book_append_sheet(wb, wsFormulas, 'Formulas Guide');

  return writeExcel(wb, 'Payroll_Register');
}

export function generateAPAgingReport(data: Record<string, unknown>[]): string {
  const wb = XLSX.utils.book_new();

  // AP Data
  const wsAP = XLSX.utils.json_to_sheet(data);
  XLSX.utils.book_append_sheet(wb, wsAP, 'AP Invoices');

  // Aging Bucket Analysis
  const agingData = data.map(row => ({
    Invoice_No: row['invoice_no'] || row['Invoice No'] || row['Invoice Number'],
    Vendor: row['vendor'] || row['Vendor'] || row['Supplier'],
    Amount: Number(row['amount_pkr'] || row['Amount'] || 0),
    Due_Date: row['due_date'] || row['Due Date'] || '',
    Aging_Flag: `=IF(TODAY()-DATEVALUE(${row['due_date'] || row['Due Date']})>90,"CRITICAL",IF(TODAY()-DATEVALUE(${row['due_date'] || row['Due Date']})>60,"60+",IF(TODAY()-DATEVALUE(${row['due_date'] || row['Due Date']})>30,"30+","CURRENT")))`,
  }));

  const wsAging = XLSX.utils.json_to_sheet(agingData);
  XLSX.utils.book_append_sheet(wb, wsAging, 'Aging Analysis');

  // Payment Priority
  const priorityData = [
    { Priority: 1, Criteria: 'Overdue > 90 days', Action: 'Immediate Payment Required' },
    { Priority: 2, Criteria: 'Overdue 60-90 days', Action: 'Schedule Payment This Week' },
    { Priority: 3, Criteria: 'Overdue 30-60 days', Action: 'Schedule Payment Next Week' },
    { Priority: 4, Criteria: 'Current (0-30 days)', Action: 'Pay on Due Date' },
  ];
  const wsPriority = XLSX.utils.json_to_sheet(priorityData);
  XLSX.utils.book_append_sheet(wb, wsPriority, 'Payment Priority');

  return writeExcel(wb, 'AP_Aging_Report');
}

export function generateARCollectionReport(data: Record<string, unknown>[]): string {
  const wb = XLSX.utils.book_new();

  // AR Data
  const wsAR = XLSX.utils.json_to_sheet(data);
  XLSX.utils.book_append_sheet(wb, wsAR, 'AR Invoices');

  // Collection Rate Sheet
  const totalIssued = data.reduce((sum, r) => sum + (Number(r['amount_pkr'] || r['Amount'] || 0)), 0);
  const totalCollected = data.reduce((sum, r) => sum + (Number(r['amount_received_pkr'] || r['Received'] || r['Payment Received'] || 0)), 0);
  const collectionRate = totalIssued > 0 ? ((totalCollected / totalIssued) * 100).toFixed(2) : '0.00';

  const collectionData = [
    { Metric: 'Total Invoiced', Value: totalIssued },
    { Metric: 'Total Collected', Value: totalCollected },
    { Metric: 'Outstanding', Value: totalIssued - totalCollected },
    { Metric: 'Collection Rate %', Value: Number(collectionRate) },
    { Metric: 'Formula', Value: '=collected/total_issued*100' },
  ];
  const wsCollection = XLSX.utils.json_to_sheet(collectionData);
  XLSX.utils.book_append_sheet(wb, wsCollection, 'Collection Summary');

  // Follow-up Template
  const followUpData = data
    .filter(row => {
      const outstanding = Number(row['amount_outstanding_pkr'] || row['Outstanding'] || 0);
      return outstanding > 0;
    })
    .map(row => ({
      Client: row['client'] || row['Client'] || row['Customer'],
      Invoice: row['invoice_no'] || row['Invoice No'],
      Amount_Due: Number(row['amount_outstanding_pkr'] || row['Outstanding'] || 0),
      Due_Date: row['due_date'] || row['Due Date'],
      Follow_Up_Email: `Subject: Payment Reminder - Invoice ${row['invoice_no'] || row['Invoice No']}

Dear ${row['client'] || row['Client']},

This is a reminder that Invoice ${row['invoice_no'] || row['Invoice No']} for PKR ${row['amount_outstanding_pkr'] || row['Outstanding']} was due on ${row['due_date'] || row['Due Date']} and remains outstanding. Kindly arrange payment at your earliest convenience.

Regards,
Accounts Department`,
    }));

  const wsFollowUp = XLSX.utils.json_to_sheet(followUpData);
  XLSX.utils.book_append_sheet(wb, wsFollowUp, 'Follow-up Emails');

  return writeExcel(wb, 'AR_Collection_Report');
}

export function generateReconciliationReport(data: Record<string, unknown>[]): string {
  const wb = XLSX.utils.book_new();

  // Reconciliation Data
  const ws = XLSX.utils.json_to_sheet(data);
  XLSX.utils.book_append_sheet(wb, ws, 'Reconciliation');

  // Variance Summary
  const bankTotal = data.reduce((sum, r) => sum + (Number(r['bank_amount'] || r['Bank Amount'] || 0)), 0);
  const bookTotal = data.reduce((sum, r) => sum + (Number(r['book_amount'] || r['Book Amount'] || r['Ledger Amount'] || 0)), 0);
  const variance = bankTotal - bookTotal;

  const varianceData = [
    { Metric: 'Bank Balance', Value: bankTotal },
    { Metric: 'Book Balance', Value: bookTotal },
    { Metric: 'Variance', Value: variance },
    { Metric: 'Status', Value: variance === 0 ? 'BALANCED' : 'VARIANCE FOUND' },
    { Metric: 'Formula', Value: '=bank_balance - book_balance' },
  ];
  const wsVariance = XLSX.utils.json_to_sheet(varianceData);
  XLSX.utils.book_append_sheet(wb, wsVariance, 'Variance Summary');

  return writeExcel(wb, 'Reconciliation_Report');
}

export function generateFinancialSnapshot(
  payrollData: Record<string, unknown>[],
  apData: Record<string, unknown>[],
  arData: Record<string, unknown>[],
): string {
  const wb = XLSX.utils.book_new();

  // KPI Dashboard
  const totalGross = payrollData.reduce((sum, r) => sum + (Number(r['gross_pay'] || r['Gross Pay'] || 0)), 0);
  const totalNet = payrollData.reduce((sum, r) => sum + (Number(r['net_pay'] || r['Net Pay'] || 0)), 0);
  const totalDeductions = payrollData.reduce((sum, r) => sum + (Number(r['total_deductions'] || r['Total Deductions'] || 0)), 0);
  const apOutstanding = apData.reduce((sum, r) => sum + (Number(r['amount_pkr'] || r['Amount'] || 0)), 0);
  const arIssued = arData.reduce((sum, r) => sum + (Number(r['amount_pkr'] || r['Amount'] || 0)), 0);
  const arCollected = arData.reduce((sum, r) => sum + (Number(r['amount_received_pkr'] || r['Received'] || 0)), 0);

  const kpis = [
    { Category: 'PAYROLL', KPI: 'Total Gross Payroll', Value: totalGross },
    { Category: 'PAYROLL', KPI: 'Total Net Payroll', Value: totalNet },
    { Category: 'PAYROLL', KPI: 'Total Deductions', Value: totalDeductions },
    { Category: 'PAYROLL', KPI: 'Employees Processed', Value: payrollData.length },
    { Category: 'PAYROLL', KPI: 'Avg Net Salary', Value: payrollData.length > 0 ? totalNet / payrollData.length : 0 },
    { Category: 'AP', KPI: 'Total AP Outstanding', Value: apOutstanding },
    { Category: 'AP', KPI: 'Invoices Pending', Value: apData.length },
    { Category: 'AR', KPI: 'Total AR Issued', Value: arIssued },
    { Category: 'AR', KPI: 'Total AR Collected', Value: arCollected },
    { Category: 'AR', KPI: 'Collection Rate %', Value: arIssued > 0 ? ((arCollected / arIssued) * 100).toFixed(2) : '0.00' },
  ];

  const wsKPI = XLSX.utils.json_to_sheet(kpis);
  XLSX.utils.book_append_sheet(wb, wsKPI, 'KPI Dashboard');

  // Individual sheets
  if (payrollData.length > 0) {
    const wsPayroll = XLSX.utils.json_to_sheet(payrollData);
    XLSX.utils.book_append_sheet(wb, wsPayroll, 'Payroll Detail');
  }

  if (apData.length > 0) {
    const wsAP = XLSX.utils.json_to_sheet(apData);
    XLSX.utils.book_append_sheet(wb, wsAP, 'AP Detail');
  }

  if (arData.length > 0) {
    const wsAR = XLSX.utils.json_to_sheet(arData);
    XLSX.utils.book_append_sheet(wb, wsAR, 'AR Detail');
  }

  return writeExcel(wb, 'Financial_Snapshot');
}

export function generateDepartmentWiseReport(data: Record<string, unknown>[]): string {
  const wb = XLSX.utils.book_new();

  // Department Summary
  const deptMap: Record<string, { count: number; totalGross: number; totalNet: number }> = {};
  data.forEach(row => {
    const dept = String(row['department'] || row['Department'] || row['Dept'] || 'Unknown');
    const gross = Number(row['gross_pay'] || row['Gross Pay'] || 0);
    const net = Number(row['net_pay'] || row['Net Pay'] || 0);

    if (!deptMap[dept]) {
      deptMap[dept] = { count: 0, totalGross: 0, totalNet: 0 };
    }
    deptMap[dept].count++;
    deptMap[dept].totalGross += gross;
    deptMap[dept].totalNet += net;
  });

  const deptData = Object.entries(deptMap).map(([dept, stats]) => ({
    Department: dept,
    Employee_Count: stats.count,
    Total_Gross: Math.round(stats.totalGross * 100) / 100,
    Total_Net: Math.round(stats.totalNet * 100) / 100,
    Avg_Gross: Math.round((stats.totalGross / stats.count) * 100) / 100,
    SUMIFS_Formula: `=SUMIFS(Net_Pay, Department, "${dept}")`,
  }));

  const wsDept = XLSX.utils.json_to_sheet(deptData);
  XLSX.utils.book_append_sheet(wb, wsDept, 'Department Summary');

  // Detailed data
  const wsDetail = XLSX.utils.json_to_sheet(data);
  XLSX.utils.book_append_sheet(wb, wsDetail, 'Employee Detail');

  return writeExcel(wb, 'Department_Wise_Report');
}

function writeExcel(wb: XLSX.WorkBook, filename: string): string {
  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}_${new Date().toISOString().split('T')[0]}.xlsx`;
  link.click();
  URL.revokeObjectURL(url);
  return filename;
}

export function downloadExcel(data: Record<string, unknown>[], filename: string) {
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Data');
  XLSX.writeFile(wb, `${filename}_${new Date().toISOString().split('T')[0]}.xlsx`);
}
