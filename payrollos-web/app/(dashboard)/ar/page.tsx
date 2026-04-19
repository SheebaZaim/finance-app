import ModulePage from '@/components/ModulePage';
import { Shield } from 'lucide-react';

export default function ARPage() {
  return (
    <ModulePage
      title="Accounts Receivable"
      description="Track client invoices, calculate collection rate, DSO, and generate follow-up reminders"
      icon={<Shield className="w-6 h-6" />}
      color="purple"
      moduleType="ar"
      apiEndpoint="/api/process-ar"
    />
  );
}
