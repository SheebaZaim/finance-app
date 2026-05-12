import { NextRequest, NextResponse } from 'next/server';
import { processTimesheets } from '@/lib/payrollEngine';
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

    const result = await processTimesheets(data);

    if (userId) {
      await ensureUser(userId);
      await prisma.auditLog.create({
        data: {
          userId, module: 'TIMESHEET', action: 'PROCESS', operatorId: userId,
          recordId: `timesheet-${Date.now()}`, status: result.status,
          newValue: JSON.stringify({
            employees: result.totalEmployees,
            totalRegularHours: result.totalRegularHours,
            totalOvertimeHours: result.totalOvertimeHours,
            estimatedGross: result.estimatedGrossPayroll,
          }),
        },
      });
    }

    return NextResponse.json(result);
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}
