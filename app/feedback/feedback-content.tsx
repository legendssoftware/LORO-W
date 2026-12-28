'use client';

import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { CircleDot, MessageSquare, Search } from 'lucide-react';
import { useSessionSync, useTokenReady } from '@/api/hooks';
import { useFeedbackInbox, useFeedbackStats, useUpdateFeedbackMutation } from '@/api/hooks/use-feedback';
import { FeatureDenied, FeatureShell } from '@/components/feature-page';
import { SearchableOptionListPicker } from '@/components/filters/searchable-filter-comboboxes';
import {
  ListThumbnail,
  ListViewToggle,
  StandardEntityCard,
  StandardEntityGrid,
  StandardListPagination,
  useResponsiveViewMode,
  useStandardListPagination,
} from '@/components/standard-list';
import { Button } from '@/components/ui/button';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { Input, filterToolbarSearchInputClassName } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { canAccessFeedback } from '@/lib/access';
import { getQueryErrorMessage } from '@/lib/api/query-error';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';

const chartConfig = { value: { label: 'Items', color: 'var(--chart-2)' } } satisfies ChartConfig;
const PAGE_SIZE_KEY = 'loro:feedback-page-size';
const FEEDBACK_STATUSES = ['NEW', 'IN_REVIEW', 'RESOLVED', 'CLOSED'] as const;

export function FeedbackContent() {
  const { t } = useTranslation('screens');
  const { isTokenReady } = useTokenReady();
  const { isSyncing: isLoading, backendUserData } = useSessionSync();
  const ready = isTokenReady && !isLoading;
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [layoutMode, setViewMode] = useResponsiveViewMode('feedback', 'list');
  const list = useFeedbackInbox(status === 'all' ? undefined : status, { enabled: ready });
  const stats = useFeedbackStats(backendUserData?.organisation?.ref ?? backendUserData?.uid, { enabled: ready });
  const update = useUpdateFeedbackMutation();

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (list.data ?? []).filter((row) => {
      if (!query) return true;
      const title = `${row.title ?? ''} ${row.comments ?? ''} ${row.status ?? ''}`.toLowerCase();
      return title.includes(query);
    });
  }, [list.data, search]);

  const { page, pageSize, total, totalPages, pageItems, setPage, handlePageSizeChange } =
    useStandardListPagination({
      items: filteredRows,
      storageKey: PAGE_SIZE_KEY,
      resetKey: `${status}|${search}`,
    });

  const byStatus = stats.data?.byStatus;
  const chart = Array.isArray(byStatus)
    ? byStatus.map((item) => ({ name: item.name, value: item.value }))
    : Object.entries(byStatus ?? {}).map(([name, value]) => ({ name, value: Number(value) || 0 }));

  if (ready && !canAccessFeedback(backendUserData?.accessLevel)) {
    return <FeatureDenied title={t('pages.feedback.title')} />;
  }

  function resolveRow(id: number) {
    void update.mutateAsync({ id, status: 'RESOLVED' }).then(
      () => toast.success(t('chrome.feedback.markedResolved')),
      (error: unknown) => toast.error(getQueryErrorMessage(error, t('chrome.feedback.couldNotUpdate'))),
    );
  }

  return (
    <FeatureShell
      tourId="feedback"
      title={t('pages.feedback.title')}
      description={t('pages.feedback.description')}
      filters={
        <SearchableOptionListPicker
          selectedValue={status}
          onValueChange={setStatus}
          options={FEEDBACK_STATUSES.map((item) => ({
            value: item,
            label: t(`chrome.feedback.status.${item}`),
          }))}
          placeholderLabelWhenAll={t('actions.allStatuses')}
          triggerIcon={<CircleDot className="text-muted-foreground" aria-hidden />}
          triggerClassName="md:w-[180px]"
          compactTriggerOnMobile
        />
      }
      toolbarLeading={<ListViewToggle value={layoutMode} onChange={setViewMode} />}
      search={
        <div className="relative w-full">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('chrome.feedback.fallbackTitle')}
            aria-label={t('chrome.feedback.fallbackTitle')}
            className={`${filterToolbarSearchInputClassName} pl-8`}
          />
        </div>
      }
      isLoading={!ready || list.isLoading}
      isError={list.isError}
      error={list.error}
      onRetry={() => void list.refetch()}
      isEmpty={filteredRows.length === 0}
      emptyMessage={t('chrome.feedback.noMatch')}
    >
      {chart.length > 0 ? (
        <ChartContainer config={chartConfig} className="h-40 w-full">
          <BarChart data={chart}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="name" tickLine={false} axisLine={false} />
            <YAxis allowDecimals={false} width={32} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="value" fill="var(--color-value)" radius={4} />
          </BarChart>
        </ChartContainer>
      ) : null}
      {layoutMode === 'list' ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('tables.title')}</TableHead>
              <TableHead>{t('tables.status')}</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageItems.map((row) => {
              const id = row.uid ?? row.id ?? 0;
              return (
                <TableRow key={id}>
                  <TableCell>
                    <span className="flex items-center gap-3">
                      <ListThumbnail
                        alt={row.title ?? t('chrome.feedback.fallbackTitle')}
                        icon={MessageSquare}
                      />
                      <span className="min-w-0 truncate">
                        {row.title ?? row.comments ?? t('chrome.feedback.fallbackTitle')}
                      </span>
                    </span>
                  </TableCell>
                  <TableCell>
                    {row.status ? t(`chrome.feedback.status.${row.status}`, { defaultValue: row.status }) : '—'}
                  </TableCell>
                  <TableCell>
                    <Button type="button" size="sm" variant="outline" onClick={() => resolveRow(id)}>
                      {t('chrome.feedback.resolve')}
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      ) : (
        <StandardEntityGrid dataTour="feedback-grid">
          {pageItems.map((row) => {
            const id = row.uid ?? row.id ?? 0;
            return (
              <StandardEntityCard key={id}>
                <div className="flex items-start gap-3">
                  <MessageSquare className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-foreground">
                      {row.title ?? row.comments ?? t('chrome.feedback.fallbackTitle')}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {row.status ? t(`chrome.feedback.status.${row.status}`, { defaultValue: row.status }) : '—'}
                    </p>
                  </div>
                </div>
                <Button type="button" size="sm" variant="outline" className="self-start" onClick={() => resolveRow(id)}>
                  {t('chrome.feedback.resolve')}
                </Button>
              </StandardEntityCard>
            );
          })}
        </StandardEntityGrid>
      )}
      <StandardListPagination
        page={page}
        totalPages={totalPages}
        total={total}
        pageSize={pageSize}
        isFetching={list.isFetching && !list.isLoading}
        onPageChange={setPage}
        onPageSizeChange={handlePageSizeChange}
        dataTour="feedback-pagination"
        className="rounded-lg border border-border"
      />
    </FeatureShell>
  );
}
