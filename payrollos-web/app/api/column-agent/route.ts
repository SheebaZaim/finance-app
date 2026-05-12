import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import Groq from 'groq';

const COLUMN_AGENT_PROMPT = `You are Payrolls Column Agent. You analyze uploaded spreadsheet data and intelligently map columns to standard names.

STANDARD COLUMN NAMES (use these EXACTLY):
- emp_id, name, department, designation
- hours_worked, hourly_rate, date
- basic_salary, house_rent, medical, conveyance, overtime_pay, gross_salary, net_salary
- cl_taken, ml_taken, matl_taken, annual_taken
- loan_deduction, other_deduction
- invoice_no, vendor, client, amount, due_date, issue_date, po_number
- bank_amount, book_amount, description

RULES:
1. Look at column header names AND sample data values to determine the best match
2. If a column contains numbers like "45000", "75000" → it's likely a salary/amount field
3. If a column contains dates → it's date, issue_date, or due_date
4. If a column has names like "Ahmed", "Sana" → it's name
5. If a column has "ENG", "HR", "FIN" → it's department
6. HRA usually means "Hourly Rate" in timesheets, NOT House Rent Allowance
7. Basic = basic_salary, Gross = gross_salary, Net = net_salary
8. CL = cl_taken (Casual Leave), ML = ml_taken (Medical Leave), Maternity = matl_taken
9. Loan = loan_deduction
10. ONLY map columns you're confident about. Leave unmapped columns as-is.

Respond with ONLY valid JSON, no markdown, no explanation:
{
  "mapping": { "original_column_name": "standard_name" },
  "suggestions": [
    { "original": "column_name", "suggested": "standard_name", "confidence": 0.95, "reason": "why" }
  ],
  "detectedType": "timesheet|payroll|ap|ar|reconciliation|unknown",
  "missingColumns": ["column_name", "column_name"],
  "rowCount": 0,
  "columnCount": 0
}

Analyze this data:`;

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { headers, sampleData } = await req.json();

    if (!headers || !sampleData) {
      return NextResponse.json({ error: 'No data provided' }, { status: 400 });
    }

    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json({ error: 'GROQ_API_KEY not set' }, { status: 500 });
    }

    // Build analysis context
    const context = JSON.stringify({
      headers,
      sampleRows: sampleData.slice(0, 5),
      totalRows: sampleData.length,
    });

    const GroqModule = (await import('groq')).default;
    const groq = new (GroqModule as any)({ apiKey: process.env.GROQ_API_KEY });

    const completion = await groq.chat.completions.create({
      messages: [
        { role: 'system', content: COLUMN_AGENT_PROMPT },
        { role: 'user', content: `Analyze this spreadsheet data:\n${context}` },
      ],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.1,
      max_tokens: 1024,
    });

    let reply = completion.choices[0]?.message?.content || '{}';

    // Strip markdown code blocks if present
    reply = reply.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();

    const result = JSON.parse(reply);

    return NextResponse.json(result);
  } catch (error: unknown) {
    console.error('Column Agent Error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Column analysis failed' },
      { status: 500 }
    );
  }
}
