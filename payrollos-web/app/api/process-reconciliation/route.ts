import { NextRequest, NextResponse } from 'next/server';
import { processReconciliation } from '@/lib/payrollEngine';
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
    const { data } = await req.json();
    if (!data || !Array.isArray(data) || data.length === 0)
      return NextResponse.json({ error: 'No data provided' }, { status: 400 });

    const result = await processReconciliation(data);

    if (userId) {
      await ensureUser(userId);

      await prisma.reconciliation.create({
        data: {
          userId,
          period: String(result.period),
          description: `Bank vs Ledger Reconciliation — ${result.matchedTransactions} matched`,
          bankAmount: Number(result.bankBalance),
          bookAmount: Number(result.bookBalance),
          variance: Number(result.variance),
          status: String(result.reconciliationStatus),
          resolved: result.reconciliationStatus === 'MATCHED',
        },
      });

      await prisma.auditLog.create({
        data: {
          userId, module: 'RECONCILIATION', action: 'PROCESS', operatorId: userId,
          recordId: `recon-${Date.now()}`, status: result.status,
          newValue: JSON.stringify({ variance: result.variance, status: result.reconciliationStatus }),
        },
      });
    }

    return NextResponse.json(result);
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}
