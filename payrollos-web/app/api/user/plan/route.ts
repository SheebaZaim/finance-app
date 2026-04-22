import { auth } from '@clerk/nextjs/server';
import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

const TRIAL_DAYS = 7;

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { clerkId: userId },
    select: { plan: true, trialStartedAt: true, email: true },
  });

  if (!user) return NextResponse.json({ plan: 'trial', trialExpired: false, daysLeft: TRIAL_DAYS });

  const trialEndsAt = new Date(user.trialStartedAt.getTime() + TRIAL_DAYS * 24 * 60 * 60 * 1000);
  const now = new Date();
  const trialExpired = user.plan === 'trial' && now > trialEndsAt;
  const daysLeft = Math.max(0, Math.ceil((trialEndsAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));

  return NextResponse.json({ plan: user.plan, trialExpired, daysLeft, email: user.email });
}
