import { NextRequest, NextResponse } from 'next/server';
import { processReconciliation } from '@/lib/payrollEngine';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { data } = body;
    if (!data || !Array.isArray(data) || data.length === 0) {
      return NextResponse.json({ error: 'No data provided' }, { status: 400 });
    }
    const result = await processReconciliation(data);
    return NextResponse.json(result);
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Failed' }, { status: 500 });
  }
}
