'use client';

import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ResponsiveFilterToolbar } from '@/components/filters/responsive-filter-toolbar';
import { QueryErrorBanner } from '@/components/query-error-banner';
import { LoadingSpinner } from '@/components/loading-spinner';
import { getErrorStatus, getQueryErrorMessage } from '@/lib/api/query-error';
import { appPageMainClass } from '@/lib/page-shell';
import { cn } from '@/lib/utils';

/** Shown when the signed-in role cannot open the route. */
export function FeatureDenied({ title }: { title: string }) {
  const { t } = useTranslation('screens');
  return (
    <main className={appPageMainClass}>
      <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{t('pages.denied')}</p>
    </main>
  );
}

type FeatureShellProps = {
  title: string;
  description: string;
  /** Prefix for driver.js anchors: `{tourId}-page-header`, `-actions`, `-filters`, `-content`. */
  tourId?: string;
  actions?: ReactNode;
  /** Underline page tabs rendered between the header and the toolbar. */
  tabs?: ReactNode;
  filters?: ReactNode;
  /** Below `md`, fold `filters` into a single Filter icon + dialog (use for 2+ filters). */
  collapseFiltersOnMobile?: boolean;
  /** Non-default filter count, shown as a badge on the mobile Filter icon. */
  activeFilterCount?: number;
  onClearFilters?: () => void;
  /** Always-inline controls after the filters (e.g. grid/list toggle). */
  toolbarLeading?: ReactNode;
  /** Sits before the action buttons so the primary button stays last. */
  search?: ReactNode;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  onRetry: () => void;
  isEmpty: boolean;
  emptyMessage: string;
  children: ReactNode;
};

function tourAttr(tourId: string | undefined, suffix: string): { 'data-tour'?: string } {
  if (!tourId) return {};
  return { 'data-tour': `${tourId}-${suffix}` };
}

/**
 * Claims-style page shell: header, filters, loading, error, and empty states.
 */
export function FeatureShell({
  title,
  description,
  tourId,
  actions,
  tabs,
  filters,
  collapseFiltersOnMobile = false,
  activeFilterCount,
  onClearFilters,
  toolbarLeading,
  search,
  isLoading,
  isError,
  error,
  onRetry,
  isEmpty,
  emptyMessage,
  children,
}: FeatureShellProps) {
  const status = getErrorStatus(error);
  const message =
    status === 403
      ? 'Your organisation may need this feature enabled.'
      : getQueryErrorMessage(error);
  const hasToolbar = Boolean(actions || filters || search || toolbarLeading);

  return (
    <main className={cn(appPageMainClass, 'flex flex-col gap-4')}>
      <div {...tourAttr(tourId, 'page-header')}>
        <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      {tabs ? <div {...tourAttr(tourId, 'tabs')}>{tabs}</div> : null}
      {hasToolbar ? (
        <ResponsiveFilterToolbar
          filters={filters}
          activeFilterCount={activeFilterCount}
          mobileInlineFilters={!collapseFiltersOnMobile}
          onClearFilters={onClearFilters}
          leading={toolbarLeading}
          search={search}
          actions={actions}
          filtersProps={tourAttr(tourId, 'filters')}
          actionsProps={tourAttr(tourId, 'actions')}
        />
      ) : null}
      {isLoading ? <LoadingSpinner wrapperClassName="py-12" /> : null}
      {isError ? (
        <div {...tourAttr(tourId, 'settled')}>
          <QueryErrorBanner message={message} onRetry={onRetry} />
        </div>
      ) : null}
      {!isLoading && !isError && isEmpty ? (
        <p
          className="rounded-lg border border-dashed px-4 py-10 text-center text-sm text-muted-foreground"
          {...tourAttr(tourId, 'content')}
        >
          {emptyMessage}
        </p>
      ) : null}
      {!isLoading && !isError && !isEmpty ? (
        <div className="flex flex-col gap-4" {...tourAttr(tourId, 'content')}>
          {children}
        </div>
      ) : null}
      {tourId && !isLoading ? (
        <span className="sr-only" {...tourAttr(tourId, 'tips')} aria-hidden>
          Tour tips
        </span>
      ) : null}
    </main>
  );
}
