import { NextRequest, NextResponse } from 'next/server';
import { processAR } from '@/lib/payrollEngine';
import { auth } from '@clerk/nextjs/server';
import { prisma } from '@/lib/prisma';

function parseDate(s: string): Date {
  const d = new Date(s);
  return isNaN(d.getTime()) ? new Date() : d;
}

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

    const result = await processAR(data);

    if (userId && Array.isArray(result.invoices)) {
      await ensureUser(userId);

      for (const inv of result.invoices) {
        try {
          const issueDate = parseDate(String(inv.issueDate || ''));
          const dueDate = parseDate(String(inv.dueDate || ''));
          const outstanding = Math.max(0, Number(inv.amount) - Number(inv.amountReceived));
          await prisma.aRInvoice.upsert({
            where: { userId_invoiceNo: { userId, invoiceNo: String(inv.invoiceNo) } },
            update: {
              client: String(inv.client), amount: Number(inv.amount),
              amountReceived: Number(inv.amountReceived), amountOutstanding: outstanding,
              issueDate, dueDate, status: String(inv.status),
              daysOverdue: Number(inv.daysOverdue) || 0, flags: inv.flags || [],
            },
            create: {
              userId, invoiceNo: String(inv.invoiceNo), client: String(inv.client),
              amount: Number(inv.amount), amountReceived: Number(inv.amountReceived),
              amountOutstanding: outstanding, issueDate, dueDate,
              status: String(inv.status), daysOverdue: Number(inv.daysOverdue) || 0,
              flags: inv.flags || [],
            },
          });
        } catch { /* skip individual row failures */ }
      }

      // Create ledger entry for total AR outstanding (debit Accounts Receivable)
      try {
        if (Number(result.totalOutstanding) > 0) {
          await prisma.ledgerEntry.create({
            data: {
              userId,
              date: new Date(),
              description: `AR Batch — ${result.totalInvoices} invoices processed (outstanding)`,
              account: 'Accounts Receivable',
              debit: Number(result.totalOutstanding),
              credit: 0,
              reference: `AR-BATCH-${Date.now()}`,
            },
          });
        }
        // Credit entry for collected amounts
        if (Number(result.totalCollected) > 0) {
          await prisma.ledgerEntry.create({
            data: {
              userId,
              date: new Date(),
              description: `AR Batch — ${result.totalInvoices} invoices processed (collected)`,
              account: 'Accounts Receivable',
              debit: 0,
              credit: Number(result.totalCollected),
              reference: `AR-BATCH-COL-${Date.now()}`,
            },
          });
        }
      } catch { /* ledger entry optional */ }

      await prisma.auditLog.create({
        data: {
          userId, module: 'AR', action: 'PROCESS', operatorId: userId,
          recordId: `ar-batch-${Date.now()}`, status: result.status,
          newValue: JSON.stringify({ count: result.totalInvoices, outstanding: result.totalOutstanding }),
        },
      });
    }

    return NextResponse.json(result);
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}
