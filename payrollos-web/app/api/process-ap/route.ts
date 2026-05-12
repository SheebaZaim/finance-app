import { NextRequest, NextResponse } from 'next/server';
import { processAP } from '@/lib/payrollEngine';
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
      return NextResponse.json({ error: 'No data' }, { status: 400 });

    const result = await processAP(data);

    if (userId && Array.isArray(result.invoices)) {
      await ensureUser(userId);

      for (const inv of result.invoices) {
        try {
          const issueDate = parseDate(String(inv.issueDate || ''));
          const dueDate = parseDate(String(inv.dueDate || ''));
          await prisma.aPInvoice.upsert({
            where: { userId_invoiceNo: { userId, invoiceNo: String(inv.invoiceNo) } },
            update: {
              vendor: String(inv.vendor), category: String(inv.category),
              amount: Number(inv.amount), issueDate, dueDate,
              status: String(inv.status), daysOutstanding: Number(inv.daysOutstanding) || 0,
              agingBucket: String(inv.agingBucket), flags: inv.flags || [],
            },
            create: {
              userId, invoiceNo: String(inv.invoiceNo), vendor: String(inv.vendor),
              category: String(inv.category), amount: Number(inv.amount),
              issueDate, dueDate, poNumber: inv.poNumber ? String(inv.poNumber) : null,
              status: String(inv.status), daysOutstanding: Number(inv.daysOutstanding) || 0,
              agingBucket: String(inv.agingBucket), flags: inv.flags || [],
            },
          });
        } catch { /* skip individual row failures */ }
      }

      // Create ledger entry for total AP
      try {
        await prisma.ledgerEntry.create({
          data: {
            userId,
            date: new Date(),
            description: `AP Batch — ${result.totalInvoices} invoices processed`,
            account: 'Accounts Payable',
            debit: 0,
            credit: Number(result.totalOutstanding),
            reference: `AP-BATCH-${Date.now()}`,
          },
        });
      } catch { /* ledger entry optional */ }

      await prisma.auditLog.create({
        data: {
          userId, module: 'AP', action: 'PROCESS', operatorId: userId,
          recordId: `ap-batch-${Date.now()}`, status: result.status,
          newValue: JSON.stringify({ count: result.totalInvoices, outstanding: result.totalOutstanding }),
        },
      });
    }

    return NextResponse.json(result);
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}
