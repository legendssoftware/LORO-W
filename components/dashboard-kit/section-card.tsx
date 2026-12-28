'use client';

import type { ReactNode } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export interface SectionCardProps {
  title: ReactNode;
  description?: ReactNode;
  /** Header actions (filters, kebab menu). */
  actions?: ReactNode;
  children: ReactNode;
  isLoading?: boolean;
  isError?: boolean;
  isEmpty?: boolean;
  emptyMessage?: ReactNode;
  onRetry?: () => void;
  className?: string;
  contentClassName?: string;
  dataTour?: string;
}

/** Card with title/subtitle, optional header actions and built-in loading, empty and error states. */
export function SectionCard({
  title,
  description,
  actions,
  children,
  isLoading,
  isError,
  isEmpty,
  emptyMessage,
  onRetry,
  className,
  contentClassName,
  dataTour,
}: SectionCardProps) {
  const { t } = useTranslation('screens');
  return (
    <Card className={cn('min-w-0 shadow-sm', className)} data-tour={dataTour}>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        {description ? <CardDescription className="text-xs">{description}</CardDescription> : null}
        {actions ? <CardAction className="flex items-center gap-1">{actions}</CardAction> : null}
      </CardHeader>
      <CardContent className={cn('min-w-0', contentClassName)}>
        {isLoading ? (
          <div className="space-y-3" aria-busy="true">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-[180px] w-full" />
          </div>
        ) : isError ? (
          <div className="flex min-h-[180px] flex-col items-center justify-center gap-2 text-center">
            <AlertCircle className="size-5 text-destructive" aria-hidden />
            <p className="text-xs text-muted-foreground">{t('chrome.common.failedToLoad')}</p>
            {onRetry ? (
              <Button type="button" variant="outline" size="sm" onClick={onRetry}>
                <RefreshCw className="mr-1.5 size-3.5" aria-hidden />
                {t('actions.retry')}
              </Button>
            ) : null}
          </div>
        ) : isEmpty ? (
          <div className="flex min-h-[120px] items-center justify-center text-center text-sm text-muted-foreground">
            {emptyMessage ?? t('dashboardKit.empty')}
          </div>
        ) : (
          children
        )}
      </CardContent>
    </Card>
  );
}
