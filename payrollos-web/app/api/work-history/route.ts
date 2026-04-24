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

    const [apInvoices, arInvoices, reconciliations, auditLogs] = await Promise.all([
      prisma.aPInvoice.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 100 }),
      prisma.aRInvoice.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 100 }),
      prisma.reconciliation.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 100 }),
      prisma.auditLog.findMany({ where: { userId }, orderBy: { timestamp: 'desc' }, take: 100 }),
    ]);

    return NextResponse.json({
      payrolls: [],
      apInvoices: apInvoices.map(i => ({
        id: i.id, invoiceNo: i.invoiceNo, vendor: i.vendor,
        amount: Number(i.amount), status: i.status, createdAt: i.createdAt,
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
