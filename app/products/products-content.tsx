'use client';

import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Layers, Monitor, Package, Plus, Search, Smartphone } from 'lucide-react';
import { filterGlyphNode } from '@/lib/filter-glyphs';
import {
  COMPACT_MOBILE_ICON_CLASS,
  CompactMobileLabel,
} from '@/lib/compact-mobile-action';
import { useApiClient, useSessionSync, useTokenReady } from '@/api/hooks';
import {
  archiveStaffProduct,
  getStaffProduct,
  listStaffProducts,
  restoreStaffProduct,
  saveStaffProduct,
  type StaffProduct,
} from '@/api/endpoints/products-admin';
import {
  readStoredPageSize,
  type VisitsPageSize,
} from '@/app/visits/components/visits-list-pagination';
import { ProductFormDialog } from '@/app/products/product-form-dialog';
import { FeatureDenied, FeatureShell } from '@/components/feature-page';
import {
  ListViewToggle,
  useResponsiveViewMode,
  StandardEntityCard,
  StandardEntityGrid,
  StandardListPagination,
} from '@/components/standard-list';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, filterToolbarSearchInputClassName } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { canAccessProductsAdmin } from '@/lib/access';
import { getQueryErrorMessage } from '@/lib/api/query-error';
import {
  emptyProductForm,
  formToProductPayload,
  isErpCatalogueProduct,
  productToForm,
  type ProductFormValues,
} from '@/lib/product-admin-form';
import { DEFAULT_PRODUCT_IMAGE_URL, getProductImageUri } from '@/lib/product-display';
import { formatZarAmount } from '@/lib/utils/zar-fx';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';

const PAGE_SIZE_KEY = 'loro:products-page-size';
const UNCATEGORISED = '__uncategorised__';

type PriceRangeKey = 'all' | '0-100' | '100-500' | '500-2000' | '2000-10000' | '10000+';

const PRICE_RANGES: Array<{ value: PriceRangeKey; label: string; min: number; max: number | null }> = [
  { value: 'all', label: 'All prices', min: 0, max: null },
  { value: '0-100', label: 'Under R 100', min: 0, max: 100 },
  { value: '100-500', label: 'R 100 – R 500', min: 100, max: 500 },
  { value: '500-2000', label: 'R 500 – R 2 000', min: 500, max: 2000 },
  { value: '2000-10000', label: 'R 2 000 – R 10 000', min: 2000, max: 10000 },
  { value: '10000+', label: 'Over R 10 000', min: 10000, max: null },
];

function productPrice(price: StaffProduct['price']): number | null {
  if (price == null || price === '') return null;
  const amount = Number(price);
  return Number.isFinite(amount) ? amount : null;
}

function formatProductPrice(price: StaffProduct['price']): string {
  const amount = productPrice(price);
  if (amount == null) return '—';
  return formatZarAmount(amount);
}

function productCategoryLabel(category: string | undefined): string {
  const trimmed = category?.trim();
  return trimmed ? trimmed : 'Uncategorised';
}

function matchesPriceRange(price: StaffProduct['price'], range: PriceRangeKey): boolean {
  if (range === 'all') return true;
  const amount = productPrice(price);
  if (amount == null) return false;
  const preset = PRICE_RANGES.find((row) => row.value === range);
  if (!preset) return true;
  if (amount < preset.min) return false;
  if (preset.max != null && amount >= preset.max) return false;
  return true;
}

function ProductSourceBadge({ isErp }: { isErp: boolean }) {
  if (isErp) {
    return (
      <Badge
        variant="outline"
        className="border-red-500/40 bg-red-500/15 text-red-600 dark:text-red-400"
      >
        <Monitor className="size-3" aria-hidden />
        ERP
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
    >
      <Smartphone className="size-3" aria-hidden />
      LORO
    </Badge>
  );
}

function ProductThumb({ product, className }: { product: StaffProduct; className?: string }) {
  const [failed, setFailed] = useState(false);
  const src = failed ? DEFAULT_PRODUCT_IMAGE_URL : getProductImageUri(product.imageUrl, product);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- remote product CDN URLs vary by org
    <img
      src={src}
      alt=""
      className={cn('object-contain bg-muted', className)}
      onError={() => setFailed(true)}
    />
  );
}

export function ProductsContent() {
  const { t } = useTranslation('screens');
  const { isTokenReady } = useTokenReady();
  const { isSyncing: isLoading, backendUserData } = useSessionSync();
  const ready = isTokenReady && !isLoading;
  const client = useApiClient();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<VisitsPageSize>(() => readStoredPageSize(PAGE_SIZE_KEY));
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'erp' | 'loro'>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [priceRangeFilter, setPriceRangeFilter] = useState<PriceRangeKey>('all');
  const [layoutMode, setViewMode] = useResponsiveViewMode('products', 'list');
  const [editingUid, setEditingUid] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<ProductFormValues>(emptyProductForm);
  const list = useQuery({
    queryKey: ['products', 'admin', page, pageSize, debouncedSearch],
    queryFn: () => listStaffProducts(client, { page, limit: pageSize, search: debouncedSearch || undefined }),
    enabled: ready,
  });
  const detail = useQuery({
    queryKey: ['products', 'admin', 'detail', editingUid],
    queryFn: () => getStaffProduct(client, editingUid!),
    enabled: ready && editingUid != null,
  });
  const save = useMutation({
    mutationFn: (payload: Parameters<typeof saveStaffProduct>[1]) => saveStaffProduct(client, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['products', 'admin'] }),
  });
  const allRows = list.data?.rows ?? [];
  const categoryOptions = useMemo(() => {
    const categories = new Set<string>();
    let hasUncategorised = false;
    for (const row of allRows) {
      const trimmed = row.category?.trim();
      if (trimmed) categories.add(trimmed);
      else hasUncategorised = true;
    }
    return {
      names: Array.from(categories).sort((a, b) => a.localeCompare(b)),
      hasUncategorised,
    };
  }, [allRows]);
  const rows = allRows.filter((row) => {
    if (sourceFilter !== 'all') {
      const erp = isErpCatalogueProduct(row);
      if (sourceFilter === 'erp' ? !erp : erp) return false;
    }
    if (categoryFilter !== 'all') {
      const trimmed = row.category?.trim();
      if (categoryFilter === UNCATEGORISED) {
        if (trimmed) return false;
      } else if (trimmed !== categoryFilter) {
        return false;
      }
    }
    if (!matchesPriceRange(row.price, priceRangeFilter)) return false;
    return true;
  });
  const meta = list.data?.meta;
  const total = meta?.total ?? rows.length;
  const totalPages = Math.max(meta?.totalPages ?? 1, 1);
  const hasActiveFilters =
    sourceFilter !== 'all' || categoryFilter !== 'all' || priceRangeFilter !== 'all' || Boolean(debouncedSearch);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (detail.data) setValues(productToForm(detail.data));
  }, [detail.data]);

  useEffect(() => {
    if (categoryFilter === 'all') return;
    if (categoryFilter === UNCATEGORISED) {
      if (!categoryOptions.hasUncategorised) setCategoryFilter('all');
      return;
    }
    if (!categoryOptions.names.includes(categoryFilter)) setCategoryFilter('all');
  }, [categoryFilter, categoryOptions]);

  if (ready && !canAccessProductsAdmin(backendUserData?.accessLevel)) {
    return <FeatureDenied title={t('pages.products.title')} />;
  }

  function openCreate() {
    setEditingUid(null);
    setValues(emptyProductForm());
    setOpen(true);
  }

  function openEdit(row: StaffProduct) {
    setValues(productToForm(row));
    setEditingUid(row.uid ?? null);
    setOpen(true);
  }

  function closeDialog() {
    setOpen(false);
    setEditingUid(null);
  }

  function handlePageSizeChange(size: VisitsPageSize) {
    setPageSize(size);
    setPage(1);
    try {
      localStorage.setItem(PAGE_SIZE_KEY, String(size));
    } catch {
      /* ignore */
    }
  }

  return (
    <>
      <FeatureShell
        tourId="products"
        title={t('pages.products.title')}
        description={t('pages.products.description')}
        actions={
          <Button compactMobile type="button" onClick={openCreate} aria-label="New product">
            <Plus className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
            <CompactMobileLabel>New product</CompactMobileLabel>
          </Button>
        }
        collapseFiltersOnMobile
        toolbarLeading={<ListViewToggle value={layoutMode} onChange={setViewMode} />}
        activeFilterCount={(categoryFilter !== 'all' ? 1 : 0) + (priceRangeFilter !== 'all' ? 1 : 0) + (sourceFilter !== 'all' ? 1 : 0)}
        filters={
          <>
            <Select
              value={categoryFilter}
              onValueChange={(value) => {
                setCategoryFilter(value);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-[180px] gap-2">
                {categoryFilter === 'all'
                  ? <Layers className="size-4 text-muted-foreground" aria-hidden />
                  : filterGlyphNode(categoryFilter, 'category')}
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  <Layers className="size-4 text-muted-foreground" aria-hidden />
                  All categories
                </SelectItem>
                {categoryOptions.hasUncategorised ? (
                  <SelectItem value={UNCATEGORISED}>
                    {filterGlyphNode(UNCATEGORISED, 'category')}
                    Uncategorised
                  </SelectItem>
                ) : null}
                {categoryOptions.names.map((name, index) => (
                  <SelectItem key={name} value={name}>
                    {filterGlyphNode(name, 'category', index)}
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={priceRangeFilter}
              onValueChange={(value) => {
                if (PRICE_RANGES.some((row) => row.value === value)) {
                  setPriceRangeFilter(value as PriceRangeKey);
                  setPage(1);
                }
              }}
            >
              <SelectTrigger className="w-[170px] gap-2">
                {filterGlyphNode(priceRangeFilter, 'price')}
                <SelectValue placeholder="Price range" />
              </SelectTrigger>
              <SelectContent>
                {PRICE_RANGES.map((range) => (
                  <SelectItem key={range.value} value={range.value}>
                    {filterGlyphNode(range.value, 'price')}
                    {range.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={sourceFilter}
              onValueChange={(value) => {
                if (value === 'all' || value === 'erp' || value === 'loro') {
                  setSourceFilter(value);
                  setPage(1);
                }
              }}
            >
              <SelectTrigger className="w-[140px] gap-2">
                {filterGlyphNode(sourceFilter, 'product-source')}
                <SelectValue placeholder={t('tables.source')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {filterGlyphNode('all', 'product-source')}
                  All sources
                </SelectItem>
                <SelectItem value="erp">
                  {filterGlyphNode('erp', 'product-source')}
                  ERP
                </SelectItem>
                <SelectItem value="loro">
                  {filterGlyphNode('loro', 'product-source')}
                  LORO
                </SelectItem>
              </SelectContent>
            </Select>
          </>
        }
        search={
          <div className="relative w-full">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('forms.products.search')}
              aria-label={t('forms.products.search')}
              className={`${filterToolbarSearchInputClassName} pl-8`}
            />
          </div>
        }
        isLoading={!ready || list.isLoading}
        isError={list.isError}
        error={list.error}
        onRetry={() => void list.refetch()}
        isEmpty={rows.length === 0 && page <= 1}
        emptyMessage={
          hasActiveFilters ? 'No products match those filters.' : 'No products in the catalogue.'
        }
      >
        {layoutMode === 'list' ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-14" />
                <TableHead>{t('tables.name')}</TableHead>
                <TableHead>{t('tables.category')}</TableHead>
                <TableHead>{t('tables.sku')}</TableHead>
                <TableHead>{t('tables.source')}</TableHead>
                <TableHead>{t('tables.price')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const erp = isErpCatalogueProduct(row);
                const category = productCategoryLabel(row.category);
                return (
                  <TableRow
                    key={row.uid ?? row.productRef ?? row.name}
                    className="cursor-pointer"
                    onClick={() => openEdit(row)}
                  >
                    <TableCell>
                      <ProductThumb
                        product={row}
                        className="size-10 rounded-md border border-border p-0.5"
                      />
                    </TableCell>
                    <TableCell>
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 font-medium text-foreground">
                          <Package className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                          <span className="truncate">{row.name}</span>
                        </p>
                        <p className="mt-0.5 truncate pl-6 text-xs text-muted-foreground">{category}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className={row.category?.trim() ? 'text-foreground' : 'text-muted-foreground'}>
                        {category}
                      </span>
                    </TableCell>
                    <TableCell>{row.sku ?? '—'}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-2">
                        <ProductSourceBadge isErp={erp} />
                        {erp && row.productReferenceCode ? (
                          <span className="text-xs text-muted-foreground">{row.productReferenceCode}</span>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell>{formatProductPrice(row.price)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        ) : (
          <StandardEntityGrid
            dataTour="products-grid"
            className="sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {rows.map((row) => {
              const erp = isErpCatalogueProduct(row);
              const category = productCategoryLabel(row.category);
              return (
                <StandardEntityCard
                  key={row.uid ?? row.productRef ?? row.name}
                  onClick={() => openEdit(row)}
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{row.name}</p>
                    <p className="mt-1 truncate text-sm text-muted-foreground">{category}</p>
                    {row.sku ? (
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">{row.sku}</p>
                    ) : null}
                  </div>
                  <ProductThumb
                    product={row}
                    className="h-36 w-full rounded-md border border-border p-2"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <ProductSourceBadge isErp={erp} />
                    <span className="text-sm font-medium text-foreground">{formatProductPrice(row.price)}</span>
                  </div>
                </StandardEntityCard>
              );
            })}
          </StandardEntityGrid>
        )}
        <StandardListPagination
          page={meta?.page ?? page}
          totalPages={totalPages}
          total={total}
          pageSize={pageSize}
          isFetching={list.isFetching && !list.isLoading}
          onPageChange={setPage}
          onPageSizeChange={handlePageSizeChange}
          dataTour="products-pagination"
          className="rounded-lg border border-border"
        />
      </FeatureShell>
      <ProductFormDialog
        open={open}
        title={editingUid ? 'Edit product' : 'New product'}
        values={values}
        saving={save.isPending || (editingUid != null && detail.isLoading)}
        canArchive={editingUid != null}
        onChange={(key, value) => setValues((current) => ({ ...current, [key]: value }))}
        onToggle={(key, value) => setValues((current) => ({ ...current, [key]: value }))}
        onClose={closeDialog}
        onSave={() => {
          void save.mutateAsync({ uid: editingUid ?? undefined, body: formToProductPayload(values) }).then(
            () => {
              toast.success('Product saved');
              closeDialog();
            },
            (error: unknown) => toast.error(getQueryErrorMessage(error, 'Could not save')),
          );
        }}
        onArchive={() => {
          if (editingUid == null) return;
          void archiveStaffProduct(client, editingUid).then(() => {
            toast.success('Archived');
            closeDialog();
            void queryClient.invalidateQueries({ queryKey: ['products', 'admin'] });
          });
        }}
        onRestore={() => {
          if (editingUid == null) return;
          void restoreStaffProduct(client, editingUid).then(() => toast.success('Restored'));
        }}
      />
    </>
  );
}
