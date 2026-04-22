import { auth } from '@clerk/nextjs/server';
import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

const ADMIN_EMAIL = 'sheeba.zaim@gmail.com';

async function isAdmin(userId: string) {
  const user = await prisma.user.findUnique({ where: { clerkId: userId }, select: { email: true } });
  return user?.email === ADMIN_EMAIL;
}

export async function GET() {
  const { userId } = await auth();
  if (!userId || !(await isAdmin(userId))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: { clerkId: true, email: true, plan: true, trialStartedAt: true, createdAt: true },
  });

  return NextResponse.json(users);
}

export async function PATCH(req: NextRequest) {
  const { userId } = await auth();
  if (!userId || !(await isAdmin(userId))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { clerkId, plan } = await req.json();
  if (!clerkId || !['trial', 'paid', 'enterprise'].includes(plan)) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  const updated = await prisma.user.update({ where: { clerkId }, data: { plan } });
  return NextResponse.json(updated);
}
