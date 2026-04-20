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

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const entries = await prisma.ledgerEntry.findMany({
    where: { userId },
    orderBy: { date: 'desc' },
  });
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
