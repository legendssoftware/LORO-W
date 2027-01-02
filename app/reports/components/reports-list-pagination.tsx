'use client';

import { ChevronLeft, ChevronRight, List, Loader2Icon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

export const REPORTS_PAGE_SIZE_OPTIONS = [10, 25, 50, 100] as const;
export type ReportsPageSize = (typeof REPORTS_PAGE_SIZE_OPTIONS)[number];

export const REPORTS_PAGE_SIZE_STORAGE_KEY = 'loro:reports-targets-page-size';

export function readStoredReportsPageSize(): ReportsPageSize {
  if (typeof window === 'undefined') return 25;
  try {
    const raw = localStorage.getItem(REPORTS_PAGE_SIZE_STORAGE_KEY);
    const n = raw != null ? Number(raw) : NaN;
    if (REPORTS_PAGE_SIZE_OPTIONS.includes(n as ReportsPageSize)) {
      return n as ReportsPageSize;
    }
  } catch {
    /* ignore */
  }
  return 25;
}

export interface ReportsListPaginationProps {
  page: number;
  totalPages: number;
  total: number;
  pageSize: ReportsPageSize;
  isFetching?: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: ReportsPageSize) => void;
  className?: string;
}

function pageNumberWindow(current: number, total: number): number[] {
  if (total <= 1) return total === 1 ? [1] : [];
  const start = Math.max(1, current - 1);
  const end = Math.min(total, current + 1);
  const pages: number[] = [];
  for (let p = start; p <= end; p++) pages.push(p);
  return pages;
}

export function ReportsListPagination({
  page,
  totalPages,
  total,
  pageSize,
  isFetching = false,
  onPageChange,
  onPageSizeChange,
  className,
}: ReportsListPaginationProps) {
  const { t } = useTranslation('screens');
  const safeTotalPages = Math.max(totalPages, total > 0 ? 1 : 0);
  const canPrev = page > 1;
  const canNext = page < safeTotalPages;
  const pageNumbers = pageNumberWindow(page, safeTotalPages);

  return (
    <div
      className={cn(
        'flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border bg-card/80 px-2 py-2 sm:px-3',
        className
      )}
      data-tour="reports-targets-pagination"
    >
      <div className="flex items-center gap-2 text-xs text-muted-foreground sm:text-sm">
        <span className="hidden sm:inline">{t('actions.rowsPerPage')}</span>
        <Select
          value={String(pageSize)}
          onValueChange={(v) => {
            const n = Number(v);
            if (REPORTS_PAGE_SIZE_OPTIONS.includes(n as ReportsPageSize)) {
              onPageSizeChange(n as ReportsPageSize);
            }
          }}
        >
          <SelectTrigger size="sm" className="h-8 w-[5.75rem] gap-1.5" aria-label={t('actions.rowsPerPage')}>
            <List className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {REPORTS_PAGE_SIZE_OPTIONS.map((size) => (
              <SelectItem key={size} value={String(size)}>
                <span className="flex items-center gap-2">
                  <List className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                  {size}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="tabular-nums">
          Page {total > 0 ? page : 0} of {safeTotalPages}
          <span className="hidden sm:inline"> · {total.toLocaleString()} total</span>
        </span>
      </div>

      <div className="flex items-center gap-1">
        {isFetching ? (
          <Loader2Icon className="mr-1 size-4 animate-spin text-muted-foreground" aria-hidden />
        ) : null}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 px-2 sm:px-3"
          disabled={!canPrev || isFetching}
          onClick={() => onPageChange(page - 1)}
          aria-label={t('actions.previousPage')}
        >
          <ChevronLeft className="size-4" />
          <span className="hidden sm:inline">{t('actions.prev')}</span>
        </Button>

        <div className="hidden items-center gap-0.5 sm:flex">
          {pageNumbers.map((p) => (
            <Button
              key={p}
              type="button"
              variant={p === page ? 'default' : 'outline'}
              size="sm"
              className={cn(
                'h-8 min-w-8 px-2 tabular-nums',
                p === page && 'bg-violet-600 text-white hover:bg-violet-700'
              )}
              disabled={isFetching}
              onClick={() => onPageChange(p)}
              aria-label={`Page ${p}`}
              aria-current={p === page ? 'page' : undefined}
            >
              {p}
            </Button>
          ))}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 px-2 sm:px-3"
          disabled={!canNext || isFetching}
          onClick={() => onPageChange(page + 1)}
          aria-label={t('actions.nextPage')}
        >
          <span className="hidden sm:inline">{t('actions.next')}</span>
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
