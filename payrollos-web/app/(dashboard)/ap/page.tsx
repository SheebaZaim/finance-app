import ModulePage from '@/components/ModulePage';
import { TrendingUp } from 'lucide-react';

export default function APPage() {
  return (
    <ModulePage
      title="Accounts Payable"
      description="Process vendor invoices, calculate aging, flag overdue/high-value/duplicate invoices"
      icon={<TrendingUp className="w-6 h-6" />}
      color="orange"
      moduleType="ap"
      apiEndpoint="/api/process-ap"
    />
  );
}
