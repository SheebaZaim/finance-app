import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({
        auditLogs: [], payrolls: [], apInvoices: [], arInvoices: [], reconciliations: [],
      });
    }

    const [payrolls, apInvoices, arInvoices, reconciliations, auditLogs] = await Promise.all([
      prisma.payroll.findMany({
        where: { userId },
        include: { employee: { select: { empId: true, name: true } } },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.aPInvoice.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 100 }),
      prisma.aRInvoice.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 100 }),
      prisma.reconciliation.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 100 }),
      prisma.auditLog.findMany({ where: { userId }, orderBy: { timestamp: 'desc' }, take: 100 }),
    ]);

    return NextResponse.json({
      payrolls: payrolls.map(p => ({
        id: p.id,
        employeeId: p.employee.empId,
        employeeName: p.employee.name,
        month: p.month,
        year: p.year,
        netPay: Number(p.netPay),
        grossPay: Number(p.grossPay),
        status: p.status,
        createdAt: p.createdAt,
      })),
      apInvoices: apInvoices.map(i => ({
        id: i.id, invoiceNo: i.invoiceNo, vendor: i.vendor,
        amount: Number(i.amount), status: i.status,
        agingBucket: i.agingBucket, daysOutstanding: i.daysOutstanding,
        createdAt: i.createdAt,
      })),
      arInvoices: arInvoices.map(i => ({
        id: i.id, invoiceNo: i.invoiceNo, client: i.client,
        amount: Number(i.amount), amountReceived: Number(i.amountReceived),
        status: i.status, createdAt: i.createdAt,
      })),
      reconciliations: reconciliations.map(r => ({
        id: r.id, period: r.period, description: r.description,
        variance: Number(r.variance), status: r.status, resolved: r.resolved, createdAt: r.createdAt,
      })),
      auditLogs: auditLogs.map(l => ({
        id: l.id, module: l.module, action: l.action,
        recordId: l.recordId, status: l.status, timestamp: l.timestamp,
      })),
    });
  } catch (error: unknown) {
    return NextResponse.json({
      auditLogs: [], payrolls: [], apInvoices: [], arInvoices: [], reconciliations: [],
      error: error instanceof Error ? error.message : 'Failed',
    });
  }
}
