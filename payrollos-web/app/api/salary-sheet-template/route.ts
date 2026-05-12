import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import * as XLSX from 'xlsx';

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const wb = XLSX.utils.book_new();

  // ── Sheet 1: Salary Input Sheet ──────────────────────────────────
  const inputHeaders = [
    'emp_id', 'name', 'department', 'designation',
    'basic_salary', 'house_rent', 'medical', 'conveyance', 'other_allowance',
    'overtime_pay', 'loan_deduction', 'other_deduction',
    'cl_entitled', 'cl_taken', 'ml_entitled', 'ml_taken',
    'annual_entitled', 'annual_taken',
  ];
  const sampleRows = [
    ['EMP001', 'Ahmed Khan', 'Finance', 'Accountant', 80000, 36000, 8000, 8000, 0, 0, 0, 0, 2, 0, 2, 0, 1, 0],
    ['EMP002', 'Sara Ali', 'HR', 'HR Officer', 65000, 29250, 6500, 6500, 0, 0, 5000, 0, 2, 1, 2, 0, 1, 0],
    ['EMP003', 'Bilal Ahmed', 'IT', 'Developer', 120000, 54000, 12000, 12000, 5000, 15000, 0, 0, 2, 0, 2, 0, 1, 0],
    ['EMP004', 'Fatima Malik', 'Operations', 'Manager', 150000, 67500, 15000, 15000, 10000, 0, 10000, 0, 2, 0, 2, 2, 1, 0],
    ['EMP005', 'Hassan Raza', 'Finance', 'Analyst', 55000, 24750, 5500, 5500, 0, 5000, 0, 0, 2, 2, 2, 0, 1, 0],
  ];
  const wsInput = XLSX.utils.aoa_to_sheet([inputHeaders, ...sampleRows]);

  // Column widths
  wsInput['!cols'] = inputHeaders.map((h, i) => ({ wch: i < 4 ? 18 : 14 }));
  XLSX.utils.book_append_sheet(wb, wsInput, 'Salary Input');

  // ── Sheet 2: Calculated Payroll (auto-formulas) ──────────────────
  const calcHeaders = [
    'Emp ID', 'Name', 'Department', 'Designation',
    'Basic', 'HRA', 'Medical', 'Conveyance', 'Other Allow', 'OT Pay',
    'Gross Pay',
    'EOBI (Employee)', 'Income Tax (Est)', 'Loan', 'LWP', 'Other Ded',
    'Total Deductions', 'Net Pay',
    'EOBI Employer',
  ];
  const calcRows: unknown[][] = [calcHeaders];
  sampleRows.forEach((_, i) => {
    const srcRow = i + 2; // row in Salary Input sheet (1-indexed, +1 for header)
    const r = i + 2;     // row in this sheet
    calcRows.push([
      { f: `='Salary Input'!A${srcRow}` },
      { f: `='Salary Input'!B${srcRow}` },
      { f: `='Salary Input'!C${srcRow}` },
      { f: `='Salary Input'!D${srcRow}` },
      { f: `='Salary Input'!E${srcRow}` },
      { f: `='Salary Input'!F${srcRow}` },
      { f: `='Salary Input'!G${srcRow}` },
      { f: `='Salary Input'!H${srcRow}` },
      { f: `='Salary Input'!I${srcRow}` },
      { f: `='Salary Input'!J${srcRow}` },
      // Gross = basic + hra + med + conv + other + ot
      { f: `=SUM(E${r}:J${r})` },
      // EOBI = MIN(gross*0.01, 370)
      { f: `=MIN(K${r}*0.01,370)` },
      // Income Tax estimate (simplified annual/12)
      { f: `=IF(K${r}*12<=600000,0,IF(K${r}*12<=1200000,(K${r}*12-600000)*0.025/12,IF(K${r}*12<=2400000,(15000+(K${r}*12-1200000)*0.125)/12,(165000+(K${r}*12-2400000)*0.2)/12)))` },
      { f: `='Salary Input'!K${srcRow}` },
      // LWP = (basic/30) * MAX(0, cl_taken-cl_entitled + ml_taken-ml_entitled + annual_taken-annual_entitled)
      { f: `=(E${r}/30)*MAX(0,('Salary Input'!N${srcRow}-'Salary Input'!M${srcRow})+('Salary Input'!P${srcRow}-'Salary Input'!O${srcRow})+('Salary Input'!R${srcRow}-'Salary Input'!Q${srcRow}))` },
      { f: `='Salary Input'!L${srcRow}` },
      // Total Deductions
      { f: `=SUM(L${r}:P${r})` },
      // Net Pay
      { f: `=K${r}-Q${r}` },
      // EOBI Employer = gross * 5%
      { f: `=K${r}*0.05` },
    ]);
  });

  // Totals row
  const lastRow = sampleRows.length + 2;
  calcRows.push([
    'TOTAL', '', '', '',
    { f: `=SUM(E2:E${lastRow - 1})` },
    '', '', '', '', '',
    { f: `=SUM(K2:K${lastRow - 1})` },
    { f: `=SUM(L2:L${lastRow - 1})` },
    { f: `=SUM(M2:M${lastRow - 1})` },
    { f: `=SUM(N2:N${lastRow - 1})` },
    { f: `=SUM(O2:O${lastRow - 1})` },
    { f: `=SUM(P2:P${lastRow - 1})` },
    { f: `=SUM(Q2:Q${lastRow - 1})` },
    { f: `=SUM(R2:R${lastRow - 1})` },
    { f: `=SUM(S2:S${lastRow - 1})` },
  ]);
  const wsCalc = XLSX.utils.aoa_to_sheet(calcRows);
  wsCalc['!cols'] = calcHeaders.map(() => ({ wch: 16 }));
  XLSX.utils.book_append_sheet(wb, wsCalc, 'Calculated Payroll');

  // ── Sheet 3: Department Summary ──────────────────────────────────
  const depts = ['Finance', 'HR', 'IT', 'Operations'];
  const deptRows: unknown[][] = [
    ['Department', 'Employee Count', 'Total Gross', 'Total Net', 'Avg Net', 'EOBI Employer Total'],
  ];
  depts.forEach(dept => {
    deptRows.push([
      dept,
      { f: `=COUNTIF('Calculated Payroll'!C:C,"${dept}")` },
      { f: `=SUMIF('Calculated Payroll'!C:C,"${dept}",'Calculated Payroll'!K:K)` },
      { f: `=SUMIF('Calculated Payroll'!C:C,"${dept}",'Calculated Payroll'!R:R)` },
      { f: `=IFERROR(AVERAGEIF('Calculated Payroll'!C:C,"${dept}",'Calculated Payroll'!R:R),0)` },
      { f: `=SUMIF('Calculated Payroll'!C:C,"${dept}",'Calculated Payroll'!S:S)` },
    ]);
  });
  const wsDept = XLSX.utils.aoa_to_sheet(deptRows);
  wsDept['!cols'] = [{ wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 14 }, { wch: 14 }, { wch: 20 }];
  XLSX.utils.book_append_sheet(wb, wsDept, 'Department Summary');

  // ── Sheet 4: Instructions ─────────────────────────────────────────
  const wsInstr = XLSX.utils.aoa_to_sheet([
    ['Payrolls — Salary Sheet Template'],
    [''],
    ['HOW TO USE THIS TEMPLATE:'],
    ['1. Go to "Salary Input" sheet'],
    ['2. Replace sample data with your employee data'],
    ['3. Add more rows by copying the last row downward'],
    ['4. All calculations update automatically in "Calculated Payroll" sheet'],
    ['5. Department totals auto-update in "Department Summary" sheet'],
    [''],
    ['COLUMN GUIDE (Salary Input):'],
    ['emp_id         → Employee ID (unique)'],
    ['name           → Full name'],
    ['department     → Department name (must match Department Summary)'],
    ['basic_salary   → Monthly basic salary in PKR'],
    ['house_rent     → HRA (default: 45% of basic)'],
    ['medical        → Medical allowance (default: 10% of basic)'],
    ['conveyance     → Conveyance allowance'],
    ['overtime_pay   → Total overtime amount for the month'],
    ['loan_deduction → Monthly loan installment'],
    ['cl_entitled    → Casual leave entitlement per month'],
    ['cl_taken       → Casual leave taken (excess = unpaid)'],
    ['ml_entitled    → Medical leave entitlement per month'],
    ['annual_entitled→ Annual leave entitlement per month'],
    [''],
    ['Once filled, upload this file to Payrolls → Payroll module to process and save to database.'],
  ]);
  XLSX.utils.book_append_sheet(wb, wsInstr, 'Instructions');

  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  return new NextResponse(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="Payrolls_Salary_Sheet_Template_${new Date().toISOString().split('T')[0]}.xlsx"`,
    },
  });
}
