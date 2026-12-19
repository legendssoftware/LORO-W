'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Newspaper, Plus, Search } from 'lucide-react';
import { useApiClient, useSessionSync, useTokenReady } from '@/api/hooks';
import { listNews, type NewsItem } from '@/api/endpoints/news';
import { FeatureDenied, FeatureShell } from '@/components/feature-page';
import {
  ListViewToggle,
  StandardEntityCard,
  StandardEntityGrid,
  StandardListPagination,
  useStandardListPagination,
  type StandardListViewMode,
} from '@/components/standard-list';
import { Button } from '@/components/ui/button';
import { Input, filterToolbarSearchInputClassName } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { canAccessNews } from '@/lib/access';
import { filterGlyphClass, filterGlyphNode } from '@/lib/filter-glyphs';
import { cn } from '@/lib/utils';
import {
  COMPACT_MOBILE_ICON_CLASS,
  CompactMobileLabel,
} from '@/lib/compact-mobile-action';
import { useIsMobile } from '@/hooks/use-mobile';
import { useTranslation } from 'react-i18next';
import { NEWS_CATEGORIES, NewsPostDialog } from './components/news-post-dialog';

const PAGE_SIZE_KEY = 'loro:news-page-size';

export function NewsContent() {
  const { t } = useTranslation('screens');
  const { isTokenReady } = useTokenReady();
  const { isSyncing: isLoading, backendUserData } = useSessionSync();
  const ready = isTokenReady && !isLoading;
  const client = useApiClient();
  const list = useQuery({ queryKey: ['news'], queryFn: () => listNews(client), enabled: ready });
  const [selected, setSelected] = useState<NewsItem | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'news' | 'event' | 'announcement'>('all');
  const [viewMode, setViewMode] = useState<StandardListViewMode>('list');
  const isMobile = useIsMobile();
  const layoutMode: StandardListViewMode = isMobile ? 'grid' : viewMode;

  const filteredRows = useMemo(() => {
    return (list.data ?? []).filter((row) => {
      if (categoryFilter !== 'all' && (row.category ?? 'news') !== categoryFilter) return false;
      const query = search.trim().toLowerCase();
      if (!query) return true;
      return `${row.title} ${row.subtitle ?? ''} ${row.category ?? ''}`.toLowerCase().includes(query);
    });
  }, [categoryFilter, list.data, search]);

  const { page, pageSize, total, totalPages, pageItems, setPage, handlePageSizeChange } =
    useStandardListPagination({
      items: filteredRows,
      storageKey: PAGE_SIZE_KEY,
      resetKey: `${search}|${categoryFilter}`,
    });

  if (ready && !canAccessNews(backendUserData?.accessLevel)) {
    return <FeatureDenied title={t('pages.news.title')} />;
  }

  function openNew() {
    setSelected({ title: '' });
  }

  function openRow(row: NewsItem) {
    setSelected(row);
  }

  return (
    <>
      <FeatureShell
        tourId="news"
        title={t('pages.news.title')}
        description={t('pages.news.description')}
        actions={
          <Button
            compactMobile
            type="button"
            onClick={openNew}
            aria-label={t('chrome.news.newPost')}
          >
            <Plus className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
            <CompactMobileLabel>{t('chrome.news.newPost')}</CompactMobileLabel>
          </Button>
        }
        filters={
          <>
            <Select
              value={categoryFilter}
              onValueChange={(value) => {
                if (value === 'all' || value === 'news' || value === 'event' || value === 'announcement') {
                  setCategoryFilter(value);
                }
              }}
            >
              <SelectTrigger className="w-[180px] gap-2">
                {categoryFilter === 'all'
                  ? <Newspaper className="size-4 text-muted-foreground" aria-hidden />
                  : filterGlyphNode(categoryFilter, 'news')}
                <SelectValue placeholder={t('forms.news.category')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  <Newspaper className="size-4 text-muted-foreground" aria-hidden />
                  All categories
                </SelectItem>
                {NEWS_CATEGORIES.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    <item.icon className={cn('size-4', filterGlyphClass(item.value, 'news'))} aria-hidden />
                    {t(item.labelKey)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <ListViewToggle value={viewMode} onChange={setViewMode} />
          </>
        }
        search={
          <div className="relative w-56">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('forms.news.search')}
              aria-label={t('forms.news.search')}
              className={`${filterToolbarSearchInputClassName} pl-8`}
            />
          </div>
        }
        isLoading={!ready || list.isLoading}
        isError={list.isError}
        error={list.error}
        onRetry={() => void list.refetch()}
        isEmpty={filteredRows.length === 0 && selected == null}
        emptyMessage="No news posts yet."
      >
        {layoutMode === 'list' ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-14" />
                <TableHead>{t('tables.title')}</TableHead>
                <TableHead>{t('tables.category')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageItems.map((row) => (
                <TableRow
                  key={row.ref ?? row.title}
                  className="cursor-pointer"
                  onClick={() => openRow(row)}
                >
                  <TableCell>
                    {row.coverImage || row.thumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element -- news cover URLs are arbitrary
                      <img
                        src={row.coverImage || row.thumbnail}
                        alt=""
                        className="size-10 rounded-md border border-border object-cover bg-muted"
                      />
                    ) : (
                      <span className="flex size-10 items-center justify-center rounded-md border border-border bg-muted">
                        <Newspaper className="size-4 text-muted-foreground" aria-hidden />
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <span className="flex items-center gap-2">
                      <Newspaper className="size-4 text-muted-foreground" aria-hidden />
                      {row.title}
                    </span>
                  </TableCell>
                  <TableCell>{row.category ?? '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <StandardEntityGrid dataTour="news-grid">
            {pageItems.map((row) => (
              <StandardEntityCard key={row.ref ?? row.title} onClick={() => openRow(row)}>
                {row.coverImage || row.thumbnail ? (
                  // eslint-disable-next-line @next/next/no-img-element -- news cover URLs are arbitrary
                  <img
                    src={row.coverImage || row.thumbnail}
                    alt=""
                    className="h-36 w-full rounded-md border border-border object-cover bg-muted"
                  />
                ) : (
                  <div className="flex h-36 w-full items-center justify-center rounded-md border border-border bg-muted">
                    <Newspaper className="size-8 text-muted-foreground" aria-hidden />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{row.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{row.category ?? '—'}</p>
                </div>
              </StandardEntityCard>
            ))}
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
          dataTour="news-pagination"
          className="rounded-lg border border-border"
        />
      </FeatureShell>
      <NewsPostDialog
        key={selected ? (selected.ref ?? 'new') : 'closed'}
        item={selected}
        onClose={() => setSelected(null)}
      />
    </>
  );
}
