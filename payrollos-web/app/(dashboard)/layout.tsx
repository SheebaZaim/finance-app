'use client';

import { AppProvider } from '@/lib/state';
import { CurrencyProvider } from '@/lib/currency';
import AppLayout from '@/components/AppLayout';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <CurrencyProvider>
      <AppProvider>
        <AppLayout>{children}</AppLayout>
      </AppProvider>
    </CurrencyProvider>
  );
}
