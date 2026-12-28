'use client';

import { useMemo, useState, type ReactNode } from 'react';
import Image from 'next/image';
import {
  File,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileType,
  HardDrive,
  Layers,
  Plus,
  Search,
  type LucideIcon,
} from 'lucide-react';
import { useSessionSync, useTokenReady, useUsers } from '@/api/hooks';
import type { LibraryDocument } from '@/api/endpoints/documents-library';
import { useDocumentsLibrary } from '@/api/hooks/use-documents-library';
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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, filterToolbarSearchInputClassName } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { canAccessDocuments, canManageDocuments, canOnlySeeOwnLeave } from '@/lib/access';
import { filterGlyphNode } from '@/lib/filter-glyphs';
import { useTranslation } from 'react-i18next';
import {
  COMPACT_MOBILE_ICON_CLASS,
  CompactMobileLabel,
} from '@/lib/compact-mobile-action';
import { AttachDocumentDialog } from './components/attach-document-dialog';
import { DocumentPreviewDialog } from './components/document-preview-dialog';
import {
  DOCUMENT_KINDS,
  DOCUMENT_SIZE_BUCKETS,
  canPreviewImage,
  documentKind,
  documentSizeBucket,
  formatFileSize,
  type DocumentKind,
  type DocumentSizeBucket,
} from './lib/document-filters';

const PAGE_SIZE_KEY = 'loro:documents-page-size';

function kindLucideIcon(kind: DocumentKind): LucideIcon {
  switch (kind) {
    case 'image':
      return FileImage;
    case 'pdf':
      return FileType;
    case 'word':
      return FileText;
    case 'spreadsheet':
      return FileSpreadsheet;
    case 'other':
      return File;
    default: {
      const unhandled: never = kind;
      return unhandled;
    }
  }
}

function kindIcon(kind: DocumentKind, className = 'size-4 shrink-0 text-muted-foreground'): ReactNode {
  const Icon = kindLucideIcon(kind);
  return <Icon className={className} aria-hidden />;
}

function rowKey(row: LibraryDocument): string {
  return String(row.uid ?? row.objectPath ?? row.ref ?? row.url);
}

export function DocumentsContent() {
  const { t } = useTranslation('screens');
  const { isTokenReady } = useTokenReady();
  const { isSyncing: isLoading, backendUserData } = useSessionSync();
  const ready = isTokenReady && !isLoading;
  const ownOnly = canOnlySeeOwnLeave(backendUserData?.accessLevel);
  const canManage = canManageDocuments(backendUserData?.accessLevel);
  const [filter, setFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'library' | 'bucket'>('all');
  const [kindFilter, setKindFilter] = useState<'all' | DocumentKind>('all');
  const [sizeFilter, setSizeFilter] = useState<'all' | DocumentSizeBucket>('all');
  const [layoutMode, setViewMode] = useResponsiveViewMode('documents', 'grid');
  const activeFilterCount =
    (sourceFilter !== 'all' ? 1 : 0) + (kindFilter !== 'all' ? 1 : 0) + (sizeFilter !== 'all' ? 1 : 0);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<LibraryDocument | null>(null);
  const users = useUsers({ enabled: ready && canManage });
  const list = useDocumentsLibrary({ enabled: ready });

  const filteredRows = useMemo(() => {
    const query = filter.toLowerCase();
    return (list.data ?? []).filter((row) => {
      if (ownOnly && row.owner?.uid && row.owner.uid !== backendUserData?.uid) return false;
      if (sourceFilter === 'library' && row.source === 'bucket') return false;
      if (sourceFilter === 'bucket' && row.source !== 'bucket') return false;
      if (kindFilter !== 'all' && documentKind(row) !== kindFilter) return false;
      if (sizeFilter !== 'all' && documentSizeBucket(row.fileSize) !== sizeFilter) return false;
      return !query || (row.title ?? '').toLowerCase().includes(query);
    });
  }, [backendUserData?.uid, filter, kindFilter, list.data, ownOnly, sizeFilter, sourceFilter]);

  const { page, pageSize, total, totalPages, pageItems, setPage, handlePageSizeChange } =
    useStandardListPagination({
      items: filteredRows,
      storageKey: PAGE_SIZE_KEY,
      resetKey: `${filter}|${sourceFilter}|${kindFilter}|${sizeFilter}`,
    });

  if (ready && !canAccessDocuments(backendUserData?.accessLevel)) {
    return <FeatureDenied title={t('pages.documents.title')} />;
  }

  function renderDownload(url: string | undefined) {
    if (!url) return null;
    return (
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={(event) => {
          event.stopPropagation();
          window.open(url, '_blank', 'noopener,noreferrer');
        }}
      >
        {t('documents.download')}
      </Button>
    );
  }

  function renderSourceBadge(row: LibraryDocument) {
    return (
      <Badge variant={row.source === 'bucket' ? 'secondary' : 'outline'}>
        {row.source === 'bucket' ? t('documents.bucket') : t('documents.library')}
      </Badge>
    );
  }

  function renderThumbnail(row: LibraryDocument) {
    const kind = documentKind(row);
    if (row.url && canPreviewImage(row)) {
      return (
        <div className="relative aspect-video w-full overflow-hidden rounded-md border border-border bg-muted/30">
          <Image
            src={row.url}
            alt={row.title ?? t('documents.untitled')}
            fill
            unoptimized
            sizes="(max-width: 640px) 100vw, 25vw"
            className="object-contain p-1"
          />
        </div>
      );
    }
    return (
      <div className="flex aspect-video w-full items-center justify-center rounded-md border border-border bg-muted/30">
        {kindIcon(kind, 'size-8 text-muted-foreground')}
      </div>
    );
  }

  return (
    <>
      <FeatureShell
        tourId="documents"
        title={t('pages.documents.title')}
        description={t('pages.documents.description')}
        actions={
          canManage ? (
            <Button
              compactMobile
              type="button"
              onClick={() => setOpen(true)}
              aria-label={t('documents.attachDocument')}
            >
              <Plus className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
              <CompactMobileLabel>{t('documents.attachDocument')}</CompactMobileLabel>
            </Button>
          ) : undefined
        }
        collapseFiltersOnMobile
        activeFilterCount={activeFilterCount}
        onClearFilters={() => {
          setSourceFilter('all');
          setKindFilter('all');
          setSizeFilter('all');
        }}
        filters={
          <>
            <SearchableOptionListPicker
              selectedValue={sourceFilter}
              onValueChange={(value) => {
                if (value === 'all' || value === 'library' || value === 'bucket') setSourceFilter(value);
              }}
              options={[
                {
                  value: 'library',
                  label: t('documents.library'),
                  icon: filterGlyphNode('library', 'document'),
                },
                {
                  value: 'bucket',
                  label: t('documents.bucket'),
                  icon: filterGlyphNode('bucket', 'document'),
                },
              ]}
              placeholderLabelWhenAll={t('documents.allSources')}
              triggerIcon={filterGlyphNode('all', 'document')}
              triggerClassName="md:w-[170px]"
            />
            <SearchableOptionListPicker
              selectedValue={kindFilter}
              onValueChange={(value) => {
                if (value === 'all' || DOCUMENT_KINDS.includes(value as DocumentKind)) {
                  setKindFilter(value as 'all' | DocumentKind);
                }
              }}
              options={DOCUMENT_KINDS.map((kind) => ({
                value: kind,
                label: t(`documents.kinds.${kind}`),
                icon: kindIcon(kind),
              }))}
              placeholderLabelWhenAll={t('documents.allTypes')}
              triggerIcon={<Layers className="text-muted-foreground" aria-hidden />}
              triggerClassName="md:w-[160px]"
            />
            <SearchableOptionListPicker
              selectedValue={sizeFilter}
              onValueChange={(value) => {
                if (value === 'all' || DOCUMENT_SIZE_BUCKETS.includes(value as DocumentSizeBucket)) {
                  setSizeFilter(value as 'all' | DocumentSizeBucket);
                }
              }}
              options={DOCUMENT_SIZE_BUCKETS.map((bucket) => ({
                value: bucket,
                label: t(`documents.sizes.${bucket}`),
              }))}
              placeholderLabelWhenAll={t('documents.allSizes')}
              triggerIcon={<HardDrive className="text-muted-foreground" aria-hidden />}
              triggerClassName="md:w-[160px]"
            />
          </>
        }
        toolbarLeading={<ListViewToggle value={layoutMode} onChange={setViewMode} />}
        search={
          <div className="relative w-full">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder={t('forms.documents.search')}
              aria-label={t('forms.documents.search')}
              className={`${filterToolbarSearchInputClassName} pl-8`}
            />
          </div>
        }
        isLoading={!ready || list.isLoading}
        isError={list.isError}
        error={list.error}
        onRetry={() => void list.refetch()}
        isEmpty={filteredRows.length === 0}
        emptyMessage={t('documents.empty')}
      >
        {layoutMode === 'list' ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('tables.title')}</TableHead>
                <TableHead className="hidden md:table-cell">{t('tables.type')}</TableHead>
                <TableHead className="hidden md:table-cell">{t('documents.sizeLabel')}</TableHead>
                <TableHead className="hidden md:table-cell">{t('tables.source')}</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageItems.map((row) => {
                const kind = documentKind(row);
                return (
                  <TableRow key={rowKey(row)} className="cursor-pointer" onClick={() => setSelected(row)}>
                    <TableCell>
                      <span className="flex items-center gap-3">
                        <ListThumbnail
                          src={row.url && canPreviewImage(row) ? row.url : null}
                          alt={row.title ?? t('documents.untitled')}
                          icon={kindLucideIcon(kind)}
                        />
                        <span className="min-w-0">
                          <span className="block truncate">{row.title ?? t('documents.untitled')}</span>
                          <span className="block text-xs text-muted-foreground md:hidden">
                            {t(`documents.kinds.${kind}`)}
                            {formatFileSize(row.fileSize) ? ` · ${formatFileSize(row.fileSize)}` : ''}
                          </span>
                        </span>
                      </span>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{t(`documents.kinds.${kind}`)}</TableCell>
                    <TableCell className="hidden md:table-cell">{formatFileSize(row.fileSize) ?? '—'}</TableCell>
                    <TableCell className="hidden md:table-cell">{renderSourceBadge(row)}</TableCell>
                    <TableCell>{renderDownload(row.url)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        ) : (
          <StandardEntityGrid dataTour="documents-grid" className="lg:grid-cols-3 xl:grid-cols-4">
            {pageItems.map((row) => {
              const kind = documentKind(row);
              const size = formatFileSize(row.fileSize);
              return (
                <StandardEntityCard key={rowKey(row)} onClick={() => setSelected(row)}>
                  {renderThumbnail(row)}
                  <div className="flex items-start gap-3">
                    {kindIcon(kind, 'mt-0.5 size-5 shrink-0 text-muted-foreground')}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-foreground">{row.title ?? t('documents.untitled')}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {t(`documents.kinds.${kind}`)}
                        {size ? ` · ${size}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    {renderSourceBadge(row)}
                    {renderDownload(row.url)}
                  </div>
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
          dataTour="documents-pagination"
          className="rounded-lg border border-border"
        />
      </FeatureShell>
      <AttachDocumentDialog open={open} onOpenChange={setOpen} users={users.data ?? []} />
      <DocumentPreviewDialog
        doc={selected}
        onOpenChange={(isOpen) => {
          if (!isOpen) setSelected(null);
        }}
        canDelete={canManage}
      />
    </>
  );
}
