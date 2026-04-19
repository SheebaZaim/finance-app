import ModulePage from '@/components/ModulePage';
import { BarChart3 } from 'lucide-react';

export default function ReconciliationPage() {
  return (
    <ModulePage
      title="Reconciliation"
      description="Match bank statement entries with ledger entries, identify variances and unmatched items"
      icon={<BarChart3 className="w-6 h-6" />}
      color="teal"
      moduleType="reconciliation"
      apiEndpoint="/api/process-reconciliation"
    />
  );
}
