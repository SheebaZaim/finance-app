import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';

const MODULE_PROMPTS: Record<string, string> = {
  payroll: `Extract employee payroll/salary data from this document text. Return a JSON object:
{"employees": [{"emp_id":"","name":"","basic_salary":0,"gross_salary":0,"deductions":0,"net_pay":0,"department":"","designation":""}], "confidence": 0.9}
Only return valid JSON, no explanation.`,

  timesheet: `Extract timesheet/attendance data from this document text. Return a JSON object:
{"employees": [{"emp_id":"","name":"","date":"","hours_worked":0,"overtime_hours":0,"regular_hours":0,"status":""}], "confidence": 0.9}
Only return valid JSON, no explanation.`,

  ap: `Extract accounts payable invoice data from this document text. Return a JSON object:
{"employees": [{"invoice_no":"","vendor":"","category":"","amount":0,"issue_date":"","due_date":"","status":"PENDING","notes":""}], "confidence": 0.9}
Only return valid JSON, no explanation.`,

  ar: `Extract accounts receivable invoice data from this document text. Return a JSON object:
{"employees": [{"invoice_no":"","client":"","amount":0,"amount_received":0,"issue_date":"","due_date":"","status":"ISSUED","notes":""}], "confidence": 0.9}
Only return valid JSON, no explanation.`,

  reconciliation: `Extract bank reconciliation data from this document text. Return a JSON object:
{"employees": [{"description":"","bank_amount":0,"book_amount":0,"variance":0,"period":"","status":"PENDING"}], "confidence": 0.9}
Only return valid JSON, no explanation.`,

  ledger: `Extract general ledger entries from this document text. Return a JSON object:
{"employees": [{"date":"","description":"","account":"","debit":0,"credit":0,"reference":""}], "confidence": 0.9}
Only return valid JSON, no explanation.`,
};

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const body = await req.json();
    const text: string = body?.text ?? '';
    const moduleType: string = body?.moduleType ?? 'payroll';

    if (!text) {
      return NextResponse.json({ error: 'No text provided' }, { status: 400 });
    }

    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json({ rawText: text, employees: [], headers: [], error: 'No AI key' }, { status: 200 });
    }

    const prompt = MODULE_PROMPTS[moduleType] ?? MODULE_PROMPTS.payroll;

    const { default: GroqClient } = await import('groq');
    const groq = new (GroqClient as any)({ apiKey: process.env.GROQ_API_KEY });

    const completion = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: prompt },
        { role: 'user', content: `Document text:\n${text.substring(0, 6000)}` },
      ],
      temperature: 0.1,
      max_tokens: 2000,
    });

    const raw = completion.choices[0]?.message?.content ?? '';

    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json({ rawText: text, employees: [], headers: [], error: 'Could not extract data' });
    }

    const parsed = JSON.parse(jsonMatch[0]);
    return NextResponse.json({
      rawText: text,
      employees: parsed.employees ?? [],
      headers: parsed.employees?.length > 0 ? Object.keys(parsed.employees[0]) : [],
      confidence: parsed.confidence ?? 0,
    });
  } catch (error: unknown) {
    console.error('PDF parse error:', error);
    return NextResponse.json({ rawText: '', employees: [], headers: [], error: 'Parse failed' });
  }
}
