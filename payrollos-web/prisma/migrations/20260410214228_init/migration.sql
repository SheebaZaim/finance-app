-- CreateTable
CREATE TABLE "Employee" (
    "id" TEXT NOT NULL,
    "empId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "designation" TEXT,
    "joinDate" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "basicSalary" DECIMAL(12,2) NOT NULL,
    "houseRent" DECIMAL(12,2) NOT NULL,
    "medicalAllow" DECIMAL(12,2) NOT NULL,
    "conveyance" DECIMAL(12,2) NOT NULL,
    "otherAllowance" DECIMAL(12,2) NOT NULL,
    "hourlyRate" DECIMAL(10,2) NOT NULL,
    "clEntitled" INTEGER NOT NULL DEFAULT 2,
    "mlEntitled" INTEGER NOT NULL DEFAULT 2,
    "matlEntitled" INTEGER NOT NULL DEFAULT 0,
    "annualEntitled" INTEGER NOT NULL DEFAULT 1,
    "clTaken" INTEGER NOT NULL DEFAULT 0,
    "mlTaken" INTEGER NOT NULL DEFAULT 0,
    "matlTaken" INTEGER NOT NULL DEFAULT 0,
    "annualTaken" INTEGER NOT NULL DEFAULT 0,
    "loanBalance" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "monthlyLoanDeduction" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Employee_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Timesheet" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "hoursWorked" DOUBLE PRECISION NOT NULL,
    "regularHours" DOUBLE PRECISION NOT NULL,
    "overtimeHours" DOUBLE PRECISION NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "flags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "weekEnding" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Timesheet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payroll" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "month" INTEGER NOT NULL,
    "year" INTEGER NOT NULL,
    "payPeriod" TEXT NOT NULL,
    "basicSalary" DECIMAL(12,2) NOT NULL,
    "houseRent" DECIMAL(12,2) NOT NULL,
    "medicalAllow" DECIMAL(12,2) NOT NULL,
    "conveyance" DECIMAL(12,2) NOT NULL,
    "otherAllowance" DECIMAL(12,2) NOT NULL,
    "overtimePay" DECIMAL(12,2) NOT NULL,
    "grossPay" DECIMAL(12,2) NOT NULL,
    "clUnpaid" INTEGER NOT NULL DEFAULT 0,
    "mlUnpaid" INTEGER NOT NULL DEFAULT 0,
    "matlUnpaid" INTEGER NOT NULL DEFAULT 0,
    "annualUnpaid" INTEGER NOT NULL DEFAULT 0,
    "leaveWithoutPay" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "eobiEmployee" DECIMAL(10,2) NOT NULL,
    "incomeTax" DECIMAL(12,2) NOT NULL,
    "loanDeduction" DECIMAL(12,2) NOT NULL,
    "otherDeduction" DECIMAL(12,2) NOT NULL,
    "totalDeductions" DECIMAL(12,2) NOT NULL,
    "netPay" DECIMAL(12,2) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Payroll_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "APInvoice" (
    "id" TEXT NOT NULL,
    "invoiceNo" TEXT NOT NULL,
    "vendor" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'PKR',
    "issueDate" DATE NOT NULL,
    "dueDate" DATE NOT NULL,
    "poNumber" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "daysOutstanding" INTEGER NOT NULL DEFAULT 0,
    "agingBucket" TEXT NOT NULL,
    "flags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "paidAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "APInvoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ARInvoice" (
    "id" TEXT NOT NULL,
    "invoiceNo" TEXT NOT NULL,
    "client" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'PKR',
    "amountReceived" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "amountOutstanding" DECIMAL(12,2) NOT NULL,
    "issueDate" DATE NOT NULL,
    "dueDate" DATE NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ISSUED',
    "daysOverdue" INTEGER NOT NULL DEFAULT 0,
    "flags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ARInvoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Reconciliation" (
    "id" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "bankAmount" DECIMAL(12,2) NOT NULL,
    "bookAmount" DECIMAL(12,2) NOT NULL,
    "variance" DECIMAL(12,2) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "resolved" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Reconciliation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "module" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "operatorId" TEXT NOT NULL,
    "recordId" TEXT NOT NULL,
    "previousValue" TEXT,
    "newValue" TEXT,
    "status" TEXT NOT NULL,
    "flags" TEXT[] DEFAULT ARRAY[]::TEXT[],

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReportHistory" (
    "id" TEXT NOT NULL,
    "reportType" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "generatedBy" TEXT NOT NULL,
    "fileUrl" TEXT,
    "summary" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReportHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Employee_empId_key" ON "Employee"("empId");

-- CreateIndex
CREATE INDEX "Timesheet_weekEnding_idx" ON "Timesheet"("weekEnding");

-- CreateIndex
CREATE INDEX "Timesheet_employeeId_idx" ON "Timesheet"("employeeId");

-- CreateIndex
CREATE UNIQUE INDEX "Timesheet_employeeId_date_weekEnding_key" ON "Timesheet"("employeeId", "date", "weekEnding");

-- CreateIndex
CREATE INDEX "Payroll_month_year_idx" ON "Payroll"("month", "year");

-- CreateIndex
CREATE UNIQUE INDEX "Payroll_employeeId_month_year_key" ON "Payroll"("employeeId", "month", "year");

-- CreateIndex
CREATE UNIQUE INDEX "APInvoice_invoiceNo_key" ON "APInvoice"("invoiceNo");

-- CreateIndex
CREATE INDEX "APInvoice_status_idx" ON "APInvoice"("status");

-- CreateIndex
CREATE INDEX "APInvoice_dueDate_idx" ON "APInvoice"("dueDate");

-- CreateIndex
CREATE UNIQUE INDEX "ARInvoice_invoiceNo_key" ON "ARInvoice"("invoiceNo");

-- CreateIndex
CREATE INDEX "ARInvoice_status_idx" ON "ARInvoice"("status");

-- CreateIndex
CREATE INDEX "ARInvoice_dueDate_idx" ON "ARInvoice"("dueDate");

-- CreateIndex
CREATE INDEX "Reconciliation_period_idx" ON "Reconciliation"("period");

-- CreateIndex
CREATE INDEX "Reconciliation_status_idx" ON "Reconciliation"("status");

-- AddForeignKey
ALTER TABLE "Timesheet" ADD CONSTRAINT "Timesheet_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payroll" ADD CONSTRAINT "Payroll_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
