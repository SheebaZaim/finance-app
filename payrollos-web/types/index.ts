export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  data?: PayrollData | APData | ARData | ReconciliationData | ReportData;
}

export interface EmployeeTimesheet {
  emp_id: string;
  name: string;
  department: string;
  date: string;
  hours_worked: number;
  regular_hrs: number;
  overtime_hrs: number;
  hourly_rate: number;
  gross_estimate: number;
  status: 'APPROVED' | 'FLAGGED';
  flags: string[];
}

export interface EmployeePayroll {
  emp_id: string;
  name: string;
  department: string;
  pay_period: string;
  basic_salary: number;
  allowances: {
    house_rent: number;
    medical: number;
    conveyance: number;
    other: number;
  };
  overtime_pay: number;
  gross_pay: number;
  deductions: {
    eobi_employee: number;
    income_tax: number;
    loan: number;
    leave_without_pay: number;
    other: number;
  };
  total_deductions: number;
  net_pay: number;
  status: 'PAID' | 'PENDING' | 'HELD';
}

export interface InvoiceAP {
  invoice_no: string;
  vendor: string;
  category: string;
  amount_pkr: number;
  issue_date: string;
  due_date: string;
  days_outstanding: number;
  aging_bucket: string;
  po_number: string;
  status: 'PENDING' | 'APPROVED' | 'PAID' | 'OVERDUE';
  flags: string[];
}

export interface InvoiceAR {
  invoice_no: string;
  client: string;
  amount_pkr: number;
  amount_received_pkr: number;
  amount_outstanding_pkr: number;
  issue_date: string;
  due_date: string;
  days_overdue: number;
  status: 'ISSUED' | 'PARTIALLY_PAID' | 'COLLECTED' | 'OVERDUE';
  flags: string[];
}

export interface PayrollData {
  module: string;
  status: string;
  total_employees?: number;
  total_regular_hrs?: number;
  total_overtime_hrs?: number;
  estimated_gross_pkr?: number;
  employees?: EmployeeTimesheet[];
  payroll?: EmployeePayroll[];
  total_gross?: number;
  total_deductions?: number;
  total_net?: number;
  eobi_employer_liability?: number;
  exceptions?: string[];
}

export interface APData {
  module: string;
  status: string;
  invoices: InvoiceAP[];
  aging_summary: {
    current_0_30: number;
    overdue_31_60: number;
    overdue_61_90: number;
    critical_90_plus: number;
  };
  total_outstanding_pkr: number;
  exceptions: string[];
}

export interface ARData {
  module: string;
  status: string;
  invoices: InvoiceAR[];
  collection_rate_percent: number;
  dso_days: number;
  total_issued_pkr: number;
  total_collected_pkr: number;
  total_outstanding_pkr: number;
  exceptions: string[];
}

export interface ReconciliationData {
  module: string;
  period: string;
  bank_balance_pkr: number;
  book_balance_pkr: number;
  variance_pkr: number;
  reconciliation_status: string;
  matched_transactions: number;
  unmatched_bank_items: string[];
  unmatched_ledger_items: string[];
  exceptions: string[];
}

export interface ReportData {
  report_type: string;
  period: string;
  data: Record<string, unknown>;
}

export interface UploadedFile {
  name: string;
  size: number;
  type: string;
  data: Record<string, unknown>[];
  headers: string[];
}
