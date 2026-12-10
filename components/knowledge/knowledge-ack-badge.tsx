'use client';

import { CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { KnowledgeAckStatus } from '@/api/types/knowledge';
import { Badge } from '@/components/ui/badge';

/** "Read required" / "Acknowledged" pill shown next to a policy, matching the mobile app. */
export function KnowledgeAckBadge({ status }: { status: KnowledgeAckStatus }) {
  const { t } = useTranslation('screens');
  switch (status) {
    case 'required':
      return (
        <Badge variant="outline" className="border-pink-200 bg-pink-50 text-pink-700 dark:border-pink-900 dark:bg-pink-950 dark:text-pink-300">
          {t('knowledge.ackStatus.required')}
        </Badge>
      );
    case 'acknowledged':
      return (
        <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
          <CheckCircle2 className="mr-1 size-3" aria-hidden />
          {t('knowledge.ackStatus.acknowledged')}
        </Badge>
      );
    case 'not_required':
      return null;
    default: {
      const exhaustive: never = status;
      return exhaustive;
    }
  }
}
