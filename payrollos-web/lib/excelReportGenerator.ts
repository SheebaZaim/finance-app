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

  // Sheet 1: Full Payroll Register
  const ws = XLSX.utils.json_to_sheet(data);
  XLSX.utils.book_append_sheet(wb, ws, 'Payroll Register');

  // Sheet 2: Pivot-Ready Data (clean columns for pivot table creation)
  const pivotData = data.map(row => ({
    Department: row['department'] || row['Department'] || 'Unknown',
    Employee: row['name'] || row['Name'] || 'Unknown',
    Emp_ID: row['emp_id'] || row['Emp ID'] || row['Employee ID'] || '',
    Basic_Salary: Number(row['basic_salary'] || row['Basic Salary'] || 0),
    Gross_Pay: Number(row['gross_pay'] || row['Gross Pay'] || row['gross'] || 0),
    Net_Pay: Number(row['net_pay'] || row['Net Pay'] || row['net'] || 0),
    Deductions: Number(row['total_deductions'] || row['Total Deductions'] || 0),
    Income_Tax: Number(row['income_tax'] || row['Income Tax'] || 0),
    EOBI: Number(row['eobi_employee'] || row['EOBI'] || 0),
    Status: row['status'] || 'PENDING',
  }));
  const wsPivot = XLSX.utils.json_to_sheet(pivotData);
  XLSX.utils.book_append_sheet(wb, wsPivot, 'Pivot Ready Data');

  // Sheet 3: VLOOKUP helper — lookup table + live formula row
  const lookupRows = data.map(row => ([
    row['emp_id'] || row['Emp ID'] || row['Employee ID'] || '',
    row['name'] || row['Name'] || 'Unknown',
    row['department'] || row['Department'] || 'Unknown',
    Number(row['gross_pay'] || row['Gross Pay'] || 0),
    Number(row['net_pay'] || row['Net Pay'] || 0),
  ]));
  const wsLookup = XLSX.utils.aoa_to_sheet([
    ['EMP_ID', 'Name', 'Department', 'Gross_Pay', 'Net_Pay'],
    ...lookupRows,
    [],
    ['--- VLOOKUP Usage ---', '', '', '', ''],
    ['Enter Emp ID here →', lookupRows[0]?.[0] || 'EMP001', '', '', ''],
    ['Gross Pay Result:', { f: `=IFERROR(VLOOKUP(B${lookupRows.length + 5},'Employee Lookup'!A:D,4,FALSE),"Not Found")` }, '', '', ''],
    ['Net Pay Result:', { f: `=IFERROR(VLOOKUP(B${lookupRows.length + 5},'Employee Lookup'!A:E,5,FALSE),"Not Found")` }, '', '', ''],
  ]);
  XLSX.utils.book_append_sheet(wb, wsLookup, 'Employee Lookup');

  // Sheet 4: Department SUMIFS — live formulas
  const depts = [...new Set(data.map(r => String(r['department'] || r['Department'] || 'Unknown')))];
  const n = pivotData.length;
  const sumRows: unknown[][] = [
    ['Department', 'Employee Count', 'Total Gross (SUMIFS)', 'Total Net (SUMIFS)', 'Avg Gross (AVERAGEIF)'],
  ];
  depts.forEach((dept, i) => {
    const row = i + 2;
    sumRows.push([
      dept,
      { f: `=COUNTIF('Pivot Ready Data'!A:A,"${dept}")` },
      { f: `=SUMIFS('Pivot Ready Data'!E:E,'Pivot Ready Data'!A:A,"${dept}")` },
      { f: `=SUMIFS('Pivot Ready Data'!F:F,'Pivot Ready Data'!A:A,"${dept}")` },
      { f: `=AVERAGEIF('Pivot Ready Data'!A:A,"${dept}",'Pivot Ready Data'!E:E)` },
    ]);
  });
  // Totals row
  sumRows.push([
    'TOTAL',
    { f: `=SUM(B2:B${depts.length + 1})` },
    { f: `=SUM(C2:C${depts.length + 1})` },
    { f: `=SUM(D2:D${depts.length + 1})` },
    '',
  ]);
  const wsSumifs = XLSX.utils.aoa_to_sheet(sumRows);
  XLSX.utils.book_append_sheet(wb, wsSumifs, 'SUMIFS by Department');

  // Sheet 5: Formulas Guide
  const wsGuide = XLSX.utils.aoa_to_sheet([
    ['Formula', 'Description', 'Example'],
    ['VLOOKUP', 'Find employee data by ID', `=VLOOKUP(A2,'Employee Lookup'!A:E,4,FALSE)`],
    ['SUMIFS', 'Sum salaries by department', `=SUMIFS(Net_Pay_column, Dept_column, "HR")`],
    ['AVERAGEIF', 'Average salary by department', `=AVERAGEIF(Dept_column, "Finance", Gross_col)`],
    ['COUNTIF', 'Count employees by department', `=COUNTIF(Dept_column, "IT")`],
    ['Gross Pay', 'Basic + HRA + Medical + Conveyance + OT', '=basic + hra + med + conv + ot'],
    ['EOBI Deduction', '1% of gross, max PKR 370', '=MIN(gross*0.01, 370)'],
    ['Net Pay', 'Gross minus all deductions', '=gross - eobi - tax - loan - lwp'],
    ['OT Pay', '1.5x rate for hours over 40/week', '=MAX(0, hrs-40) * rate * 1.5'],
    ['FBR Tax', 'Annual income tax / 12 months', 'See FBR slab table'],
  ]);
  XLSX.utils.book_append_sheet(wb, wsGuide, 'Formulas Guide');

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
