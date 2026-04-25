import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { prisma } from '@/lib/prisma';

async function ensureUser(userId: string, email: string) {
  await prisma.user.upsert({
    where: { clerkId: userId },
    update: {},
    create: { clerkId: userId, email },
  });
}

export async function GET(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const module = new URL(req.url).searchParams.get('module');

  const entries = await prisma.ledgerEntry.findMany({
    where: { userId },
    orderBy: { date: 'desc' },
  });

  if (module === 'ar') {
    const arTerms = ['receivable', 'a/r', ' ar ', 'ar-', 'ar_', 'arinvoice', 'ar invoice', 'ar batch'];
    return NextResponse.json(entries.filter(e => {
      const acc = (e.account || '').toLowerCase();
      const desc = (e.description || '').toLowerCase();
      return arTerms.some(t => acc.includes(t) || desc.includes(t)) || acc === 'ar';
    }));
  }

  if (module === 'ap') {
    const apTerms = ['payable', 'a/p', ' ap ', 'ap-', 'ap_', 'apinvoice', 'ap invoice', 'ap batch'];
    return NextResponse.json(entries.filter(e => {
      const acc = (e.account || '').toLowerCase();
      const desc = (e.description || '').toLowerCase();
      return apTerms.some(t => acc.includes(t) || desc.includes(t)) || acc === 'ap';
    }));
  }

  return NextResponse.json(entries);
}

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const { date, description, account, debit, credit, reference, email } = body;

  await ensureUser(userId, email || '');

  const entry = await prisma.ledgerEntry.create({
    data: {
      userId,
      date: new Date(date),
      description,
      account,
      debit: debit || 0,
      credit: credit || 0,
      reference: reference || '',
    },
  });
  return NextResponse.json(entry);
}

export async function DELETE(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await req.json();
  await prisma.ledgerEntry.deleteMany({ where: { id, userId } });
  return NextResponse.json({ success: true });
}
