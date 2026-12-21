'use client';

import { CreditCard, TrendingUp } from 'lucide-react';
import type { ClientProfileData } from '@/api/types/client-portal';
import { LazySection, SectionNav } from '@/components/dashboard-kit';
import { ClientReportsCreditTab } from './client-reports-credit-tab';
import { ClientReportsSalesTab } from './client-reports-sales-tab';

const CLIENT_REPORT_SECTIONS = [
  { id: 'client-credit', label: 'Credit', icon: CreditCard },
  { id: 'client-sales', label: 'Sales', icon: TrendingUp },
] as const;

/** Client reports as one scrolling page: credit then sales, with a sticky jump nav. */
export function ClientReportsTabs({ client }: { client: ClientProfileData }) {
  return (
    <div className="w-full">
      <SectionNav items={CLIENT_REPORT_SECTIONS} ariaLabel="Report sections" className="mb-6" />
      <div className="space-y-10">
        <LazySection id="client-credit" title="Credit" eager>
          <ClientReportsCreditTab client={client} />
        </LazySection>
        <LazySection id="client-sales" title="Sales">
          <ClientReportsSalesTab client={client} />
        </LazySection>
      </div>
    </div>
  );
}
