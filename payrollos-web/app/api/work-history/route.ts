import { NextResponse } from 'next/server';
import * as fs from 'fs';
import * as path from 'path';

// Simple file-based storage — works immediately, no database needed
const DATA_DIR = process.env.VERCEL ? '/tmp/payroll-data' : path.join(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

function readJSON(key: string): any[] {
  const file = path.join(DATA_DIR, `${key}.json`);
  if (!fs.existsSync(file)) return [];
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return []; }
}

function writeJSON(key: string, data: any[]) {
  fs.writeFileSync(path.join(DATA_DIR, `${key}.json`), JSON.stringify(data, null, 2));
}

function appendJSON(key: string, item: any) {
  const data = readJSON(key);
  data.push(item);
  writeJSON(key, data);
}

export async function GET() {
  try {
    const auditLogs = readJSON('audit');
    const payrolls = readJSON('payroll');
    const apInvoices = readJSON('ap_invoices');
    const arInvoices = readJSON('ar_invoices');
    const reconciliations = readJSON('reconciliation');

    return NextResponse.json({
      auditLogs: auditLogs.map((l: any, i: number) => ({ id: `a${i}`, ...l })),
      payrolls: payrolls.map((p: any, i: number) => ({ id: `p${i}`, ...p })),
      apInvoices: apInvoices.map((i: any, idx: number) => ({ id: `ap${idx}`, ...i })),
      arInvoices: arInvoices.map((i: any, idx: number) => ({ id: `ar${idx}`, ...i })),
      reconciliations: reconciliations.map((r: any, idx: number) => ({ id: `r${idx}`, ...r })),
    });
  } catch (error: unknown) {
    return NextResponse.json({
      auditLogs: [], payrolls: [], apInvoices: [], arInvoices: [], reconciliations: [],
      error: error instanceof Error ? error.message : 'Failed',
    });
  }
}
