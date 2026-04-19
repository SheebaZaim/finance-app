import ModulePage from '@/components/ModulePage';
import { DollarSign } from 'lucide-react';

export default function PayrollPage() {
  return (
    <ModulePage
      title="Payroll Processing"
      description="Calculate employee salaries with FBR income tax, EOBI deductions, loans, and leave without pay"
      icon={<DollarSign className="w-6 h-6" />}
      color="green"
      moduleType="payroll"
      apiEndpoint="/api/process-payroll"
    />
  );
}
