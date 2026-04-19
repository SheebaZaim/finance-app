import { NextRequest, NextResponse } from 'next/server';
import { processAP } from '@/lib/payrollEngine';

export async function POST(req: NextRequest) {
  try {
    const { data } = await req.json();
    if (!data || !Array.isArray(data) || data.length === 0) return NextResponse.json({ error: 'No data' }, { status: 400 });
    return NextResponse.json(await processAP(data));
  } catch (e: unknown) { return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 }); }
}
