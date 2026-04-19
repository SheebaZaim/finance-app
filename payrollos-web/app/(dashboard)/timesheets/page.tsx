import ModulePage from '@/components/ModulePage';
import { Clock } from 'lucide-react';

export default function TimesheetsPage() {
  return (
    <ModulePage
      title="Timesheet Processing"
      description="Upload employee timesheets to validate hours, calculate regular/overtime hours, and estimate gross payroll"
      icon={<Clock className="w-6 h-6" />}
      color="blue"
      moduleType="timesheet"
      apiEndpoint="/api/process-timesheets"
    />
  );
}
