'use client';

import type { ComponentProps } from 'react';
import { ReportsListPagination } from './reports-list-pagination';
import { ReportsTargetsTable } from './reports-targets-table';

interface TargetsTableSectionProps {
  table: ComponentProps<typeof ReportsTargetsTable>;
  /** Omitted for single-user (self) scope. */
  pagination?: ComponentProps<typeof ReportsListPagination>;
}

/**
 * Targets table card. Height is capped so the table scrolls inside the card while the
 * surrounding reports page keeps scrolling to the next section.
 */
export function TargetsTableSection({ table, pagination }: TargetsTableSectionProps) {
  return (
    <div
      className="flex flex-col overflow-hidden rounded border border-border bg-card shadow-sm"
      data-slot="reports-targets-panel"
    >
      <div className="max-h-[70vh] min-h-0 overflow-auto">
        <ReportsTargetsTable {...table} />
      </div>
      {pagination ? <ReportsListPagination {...pagination} /> : null}
    </div>
  );
}
