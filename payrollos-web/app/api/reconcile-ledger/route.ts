import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { prisma } from '@/lib/prisma';

function normalize(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '').trim();
}

function scoreMatch(bankDesc: string, ledgerDesc: string, bankAmt: number, ledgerAmt: number): number {
  let score = 0;
  if (Math.abs(bankAmt - ledgerAmt) < 0.01) score += 60;
  else if (Math.abs(bankAmt - ledgerAmt) / Math.max(bankAmt, ledgerAmt) < 0.01) score += 40;

  const bn = normalize(bankDesc);
  const ln = normalize(ledgerDesc);
  if (bn === ln) score += 40;
  else if (bn.includes(ln) || ln.includes(bn)) score += 25;
  else {
    const bWords = bn.split('').slice(0, 6).join('');
    const lWords = ln.split('').slice(0, 6).join('');
    if (bWords === lWords) score += 15;
  }
  return score;
}

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { bankData, fromDate, toDate } = body;

    if (!bankData || !Array.isArray(bankData) || bankData.length === 0)
      return NextResponse.json({ error: 'No bank statement data provided' }, { status: 400 });

    const from = fromDate ? new Date(fromDate) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const to = toDate ? new Date(toDate) : new Date();
    to.setHours(23, 59, 59, 999);

    // Pull ledger entries for date range
    const ledgerEntries = await prisma.ledgerEntry.findMany({
      where: { userId, date: { gte: from, lte: to } },
      orderBy: { date: 'asc' },
    });

    // Parse bank statement rows
    interface BankRow {
      date: string;
      description: string;
      amount: number;
      type: string;
      raw: Record<string, unknown>;
    }
    const bankRows: BankRow[] = bankData.map((r: Record<string, unknown>) => ({
      date: String(r['date'] || r['Date'] || r['transaction_date'] || ''),
      description: String(r['description'] || r['Description'] || r['narration'] || r['Narration'] || r['particulars'] || ''),
      amount: Math.abs(Number(r['amount'] || r['Amount'] || r['debit'] || r['credit'] || r['Debit'] || r['Credit'] || 0)),
      type: String(r['type'] || r['Type'] || r['dr_cr'] || (Number(r['debit'] || 0) > 0 ? 'debit' : 'credit')).toLowerCase(),
      raw: r,
    }));

    // Match bank rows against ledger entries
    const usedLedgerIds = new Set<string>();
    const matched: unknown[] = [];
    const unmatchedBank: unknown[] = [];

    for (const bank of bankRows) {
      let bestScore = 0;
      let bestLedger: typeof ledgerEntries[0] | null = null;

      for (const ledger of ledgerEntries) {
        if (usedLedgerIds.has(ledger.id)) continue;
        const ledgerAmt = Math.max(Number(ledger.debit), Number(ledger.credit));
        const score = scoreMatch(bank.description, ledger.description, bank.amount, ledgerAmt);
        if (score > bestScore) { bestScore = score; bestLedger = ledger; }
      }

      if (bestLedger && bestScore >= 60) {
        usedLedgerIds.add(bestLedger.id);
        matched.push({
          bankDate: bank.date,
          bankDesc: bank.description,
          bankAmount: bank.amount,
          ledgerDate: bestLedger.date,
          ledgerDesc: bestLedger.description,
          ledgerAccount: bestLedger.account,
          ledgerDebit: Number(bestLedger.debit),
          ledgerCredit: Number(bestLedger.credit),
          matchScore: bestScore,
          status: Math.abs(bank.amount - Math.max(Number(bestLedger.debit), Number(bestLedger.credit))) < 0.01 ? 'EXACT' : 'NEAR',
        });
      } else {
        unmatchedBank.push({
          date: bank.date,
          description: bank.description,
          amount: bank.amount,
          reason: bestScore > 0 ? `Best match score: ${bestScore}/100 (below threshold)` : 'No ledger entry found',
        });
      }
    }

    // Ledger entries not matched to any bank row
    const unmatchedLedger = ledgerEntries
      .filter(l => !usedLedgerIds.has(l.id))
      .map(l => ({
        date: l.date,
        description: l.description,
        account: l.account,
        debit: Number(l.debit),
        credit: Number(l.credit),
      }));

    const bankTotal = bankRows.reduce((s, r) => s + r.amount, 0);
    const ledgerTotal = ledgerEntries.reduce((s, l) => s + Math.max(Number(l.debit), Number(l.credit)), 0);
    const variance = Math.round((bankTotal - ledgerTotal) * 100) / 100;
    const matchRate = bankRows.length > 0 ? Math.round((matched.length / bankRows.length) * 100) : 0;

    // Save to DB
    try {
      await prisma.reconciliation.create({
        data: {
          userId,
          period: `${from.toLocaleDateString('en-PK')} – ${to.toLocaleDateString('en-PK')}`,
          description: `Bank statement matched against ${ledgerEntries.length} ledger entries`,
          bankAmount: bankTotal,
          bookAmount: ledgerTotal,
          variance,
          status: variance === 0 && unmatchedBank.length === 0 ? 'BALANCED' : 'PENDING_ITEMS',
          resolved: variance === 0 && unmatchedBank.length === 0 && unmatchedLedger.length === 0,
        },
      });
    } catch { /* non-fatal */ }

    return NextResponse.json({
      period: `${from.toLocaleDateString('en-PK')} – ${to.toLocaleDateString('en-PK')}`,
      bankRows: bankRows.length,
      ledgerEntries: ledgerEntries.length,
      matched: matched.length,
      matchRate,
      bankTotal: Math.round(bankTotal * 100) / 100,
      ledgerTotal: Math.round(ledgerTotal * 100) / 100,
      variance,
      status: variance === 0 && unmatchedBank.length === 0 ? 'BALANCED' : 'VARIANCE_FOUND',
      matchedItems: matched,
      unmatchedBank,
      unmatchedLedger,
    });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}
