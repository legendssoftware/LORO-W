'use client';

import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

export interface StepReviewItem {
  label: string;
  value: ReactNode;
}

function isEmptyValue(value: ReactNode): boolean {
  return value == null || value === '' || value === false;
}

/** Read-only summary used as the final "Review" step of short forms. */
export function StepReviewList({ items }: { items: readonly StepReviewItem[] }) {
  const { t } = useTranslation('screens');
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{t('stepForm.reviewHint')}</p>
      <dl className="grid grid-cols-1 gap-x-6 gap-y-3 rounded-md border p-4 text-sm sm:grid-cols-2">
        {items.map((item) => (
          <div key={item.label} className="min-w-0">
            <dt className="text-muted-foreground">{item.label}</dt>
            <dd className="font-medium break-words">
              {isEmptyValue(item.value) ? t('stepForm.empty') : item.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
