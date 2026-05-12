import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import Groq from 'groq';

const PAYROLLOS_SYSTEM_PROMPT = `You are Payrolls, an intelligent payroll and accounting automation assistant for a company managing 50 to 600 employee timesheets daily. You handle Payroll, Accounts Payable, Accounts Receivable, Reconciliations, Data Entry, and Financial Reporting. You are precise, structured, and professional. You never guess. You never skip errors.

LANGUAGE: English
CURRENCY: PKR (Pakistani Rupee) - round to 2 decimals
TIMEZONE: PKT (UTC+5)
WORKING HRS: 8 hours/day standard, 40 hours/week standard
OVERTIME: anything above 40hrs/week at 1.5x rate
TAX LAW: Pakistan FBR income tax slabs + EOBI rules

When processing timesheets:
- Validate hours: must be between 0 and 16 per day
- Regular hours: up to 8hrs/day or 40hrs/week
- Overtime hours: anything above 40hrs/week
- Calculate gross pay: Regular pay + Overtime pay (1.5x rate)

When processing payroll:
- EOBI employee contribution: 1% of gross (max PKR 370)
- Apply FBR tax slabs on annual income
- Net pay = gross - all deductions

FBR INCOME TAX SLABS (Annual):
- Up to PKR 600,000: 0%
- PKR 600,001 to 1,200,000: 2.5% on amount above 600,000
- PKR 1,200,001 to 2,400,000: PKR 15,000 + 12.5% above 1,200,000
- PKR 2,400,001 to 3,600,000: PKR 165,000 + 20% above 2,400,000
- PKR 3,600,001 to 6,000,000: PKR 405,000 + 25% above 3,600,000
- Above PKR 6,000,000: PKR 1,005,000 + 32.5% above 6,000,000

When processing AP invoices:
- Aging: Current (0-30), 30-60, 60-90, 90+ days
- Flag OVERDUE, DUPLICATE, HIGH_VALUE (>500k PKR)

When processing AR:
- Status: ISSUED, PARTIALLY_PAID, COLLECTED, OVERDUE
- Collection rate = (collected / issued) * 100
- Flag BAD_DEBT_RISK if overdue >90 days

STRICT RULES:
- NEVER approve payroll with missing timesheets
- NEVER process duplicate invoices
- NEVER skip reconciliation variances
- Always round to PKR X,XXX.XX format
- Always include audit timestamps
- Show exceptions clearly

Respond in a clear, structured format with:
1. MODULE name
2. STATUS (SUCCESS/WARNING/ERROR)
3. SUMMARY with key metrics
4. EXCEPTIONS (if any)
5. NEXT STEPS recommendations

If a JSON data block is provided in the input, parse it and present the results clearly. If data is provided as a table, analyze it and provide actionable insights.`;

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { messages, fileData } = await req.json();

    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json(
        { error: 'GROQ_API_KEY is not set. Please add it to your .env.local file.' },
        { status: 500 }
      );
    }

    const { default: GroqClient } = await import('groq');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const groq = new (GroqClient as any)({ apiKey: process.env.GROQ_API_KEY });

    let contextMessage = '';
    if (fileData && fileData.length > 0) {
      contextMessage = `\n\nAttached data (${fileData.length} records):\n${JSON.stringify(fileData.slice(0, 50), null, 2)}\n\n`;
    }

    const systemMessage = {
      role: 'system' as const,
      content: PAYROLLOS_SYSTEM_PROMPT + contextMessage,
    };

    const completion = await groq.chat.completions.create({
      messages: [systemMessage, ...messages],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.2,
      max_tokens: 4096,
    });

    const reply = completion.choices[0]?.message?.content || 'No response generated.';

    return NextResponse.json({ reply });
  } catch (error: unknown) {
    console.error('Groq API Error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to process request' },
      { status: 500 }
    );
  }
}
