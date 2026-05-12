import { NextRequest, NextResponse } from 'next/server';
import { processPayroll } from '@/lib/payrollEngine';
import { auth } from '@clerk/nextjs/server';
import { prisma } from '@/lib/prisma';

async function ensureUser(userId: string) {
  await prisma.user.upsert({
    where: { clerkId: userId },
    update: {},
    create: { clerkId: userId, email: '' },
  });
}

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { data, payPeriod } = await req.json();
    if (!data || !Array.isArray(data) || data.length === 0)
      return NextResponse.json({ error: 'No data provided' }, { status: 400 });

    const result = await processPayroll(data, payPeriod);

    if (userId && Array.isArray(result.employees)) {
      await ensureUser(userId);
      const now = new Date();
      const month = now.getMonth() + 1;
      const year = now.getFullYear();

      for (const emp of result.employees) {
        try {
          // Upsert the employee record first
          const employee = await prisma.employee.upsert({
            where: { userId_empId: { userId, empId: String(emp.empId) } },
            update: {
              name: String(emp.name), department: String(emp.department),
              basicSalary: Number(emp.basicSalary) || 0,
              houseRent: Number(emp.houseRent) || 0,
              medicalAllow: Number(emp.medicalAllow) || 0,
              conveyance: Number(emp.conveyance) || 0,
              otherAllowance: Number(emp.otherAllowance) || 0,
            },
            create: {
              userId, empId: String(emp.empId), name: String(emp.name),
              department: String(emp.department),
              basicSalary: Number(emp.basicSalary) || 0,
              houseRent: Number(emp.houseRent) || 0,
              medicalAllow: Number(emp.medicalAllow) || 0,
              conveyance: Number(emp.conveyance) || 0,
              otherAllowance: Number(emp.otherAllowance) || 0,
              hourlyRate: 0,
            },
          });

          // Upsert payroll record for this employee
          await prisma.payroll.upsert({
            where: { employeeId_month_year: { employeeId: employee.id, month, year } },
            update: {
              grossPay: Number(emp.grossPay) || 0,
              netPay: Number(emp.netPay) || 0,
              totalDeductions: Number(emp.totalDeductions) || 0,
              incomeTax: Number(emp.incomeTax) || 0,
              eobiEmployee: Number(emp.eobiEmployee) || 0,
              status: String(emp.status) || 'PENDING',
            },
            create: {
              userId, employeeId: employee.id, month, year,
              payPeriod: String(result.payPeriod),
              basicSalary: Number(emp.basicSalary) || 0,
              houseRent: Number(emp.houseRent) || 0,
              medicalAllow: Number(emp.medicalAllow) || 0,
              conveyance: Number(emp.conveyance) || 0,
              otherAllowance: Number(emp.otherAllowance) || 0,
              overtimePay: Number(emp.overtimePay) || 0,
              grossPay: Number(emp.grossPay) || 0,
              leaveWithoutPay: Number(emp.leaveWithoutPay) || 0,
              eobiEmployee: Number(emp.eobiEmployee) || 0,
              incomeTax: Number(emp.incomeTax) || 0,
              loanDeduction: Number(emp.monthlyLoanDeduction) || 0,
              otherDeduction: Number(emp.otherDeduction) || 0,
              totalDeductions: Number(emp.totalDeductions) || 0,
              netPay: Number(emp.netPay) || 0,
              status: String(emp.status) || 'PENDING',
            },
          });
        } catch { /* skip individual employee failures */ }
      }

      await prisma.auditLog.create({
        data: {
          userId, module: 'PAYROLL', action: 'PROCESS', operatorId: userId,
          recordId: `payroll-${month}-${year}-${Date.now()}`, status: result.status,
          newValue: JSON.stringify({ employees: result.totalEmployees, totalNet: result.totalNet }),
        },
      });
    }

    return NextResponse.json(result);
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}
