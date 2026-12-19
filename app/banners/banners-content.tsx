'use client';

import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  ImageIcon,
  Plus,
  RefreshCw,
  Save,
  Search,
  Smartphone,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import {
  COMPACT_MOBILE_ICON_CLASS,
  CompactMobileLabel,
} from '@/lib/compact-mobile-action';
import { useApiClient } from '@/api/hooks/use-api-client';
import { useSessionSync } from '@/api/hooks/use-session-sync';
import { useTokenReady } from '@/api/hooks/use-token-ready';
import {
  deleteOrganisationBanner,
  getOrganisationBanners,
  patchActiveOrganisationBanners,
  patchOrganisationBanner,
  postConfirmOrganisationBanners,
  postOrganisationBanner,
  postPreviewOrganisationBanners,
} from '@/api/endpoints/organisation-banner';
import { getShopBanners } from '@/api/endpoints/shop';
import type {
  BannerSuggestion,
  CreateOrganisationBannerBody,
  OrganisationBannerRecord,
} from '@/api/types/organisation-banner';
import { settingsOrgBannersKey } from '@/api/query-keys/settings';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';
import {
  BANNER_CATEGORIES,
  BannerFormDialog,
  validateBannerForm,
} from '@/components/settings/banner-form-dialog';
import { FeatureDenied, FeatureShell } from '@/components/feature-page';
import {
  ListViewToggle,
  StandardEntityCard,
  StandardEntityGrid,
  StandardListPagination,
  useStandardListPagination,
  type StandardListViewMode,
} from '@/components/standard-list';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input, filterToolbarSearchInputClassName } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  BANNER_SCHEDULE_FILTERS,
  bannerScheduleFilterLabel,
  bannerScheduleStatusLabel,
  getBannerScheduleLabel,
  getBannerScheduleStatus,
  type BannerScheduleFilter,
  type BannerScheduleStatus,
} from '@/lib/banner-schedule';
import { canManageBanners } from '@/lib/access';

const PAGE_SIZE_KEY = 'loro:banners-page-size';
const DAILY_AI_LIMIT = 5;

function emptyBannerBody(): CreateOrganisationBannerBody {
  return {
    title: '',
    subtitle: '',
    description: '',
    image: '',
    category: 'promotions',
    isPublished: true,
    startsAt: new Date().toISOString(),
    endsAt: null,
  };
}

function recordToForm(record: OrganisationBannerRecord): CreateOrganisationBannerBody {
  return {
    title: record.title,
    subtitle: record.subtitle,
    description: record.description,
    image: record.image,
    category: record.category,
    isPublished: record.isPublished,
    startsAt: record.startsAt ?? new Date().toISOString(),
    endsAt: record.endsAt,
  };
}

function formToPreviewRecord(form: CreateOrganisationBannerBody, uid = 0): OrganisationBannerRecord {
  return {
    uid,
    title: form.title,
    subtitle: form.subtitle,
    description: form.description,
    image: form.image,
    category: form.category,
    isPublished: form.isPublished ?? true,
    isAiGenerated: false,
    sourceNewsUid: null,
    carouselOrder: null,
    startsAt: form.startsAt ?? null,
    endsAt: form.endsAt ?? null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function scheduleStatusBadge(status: BannerScheduleStatus) {
  switch (status) {
    case 'live':
      return <Badge className="bg-green-600">{bannerScheduleStatusLabel(status)}</Badge>;
    case 'scheduled':
      return <Badge variant="secondary">{bannerScheduleStatusLabel(status)}</Badge>;
    case 'ended':
      return <Badge variant="outline">{bannerScheduleStatusLabel(status)}</Badge>;
    case 'hidden':
      return <Badge variant="outline">{bannerScheduleStatusLabel(status)}</Badge>;
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}

function carouselSlotBadge(status: BannerScheduleStatus, rank: number) {
  switch (status) {
    case 'live':
      return <Badge className="bg-violet-600">Active #{rank}</Badge>;
    case 'scheduled':
      return <Badge className="bg-violet-600">Queued #{rank}</Badge>;
    case 'ended':
      return <Badge variant="outline">Slot #{rank}</Badge>;
    case 'hidden':
      return <Badge variant="outline">Slot #{rank}</Badge>;
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}

export function BannersContent() {
  const { t } = useTranslation('screens');
  const client = useApiClient();
  const queryClient = useQueryClient();
  const { isTokenReady } = useTokenReady();
  const { isSyncing: isLoading, backendUserData } = useSessionSync();
  const ready = isTokenReady && !isLoading;
  const orgRef = backendUserData?.organisationRef ?? '';
  const canManage = canManageBanners(backendUserData?.accessLevel);
  const enabled = Boolean(orgRef) && ready && canManage;

  const [editingUid, setEditingUid] = useState<number | 'new' | null>(null);
  const [form, setForm] = useState<CreateOrganisationBannerBody>(() => emptyBannerBody());
  const [previewBanner, setPreviewBanner] = useState<OrganisationBannerRecord | null>(null);
  const [deleteUid, setDeleteUid] = useState<number | null>(null);
  const [draftActiveUids, setDraftActiveUids] = useState<number[]>([]);
  const [aiDialogOpen, setAiDialogOpen] = useState(false);
  const [aiTheme, setAiTheme] = useState('sales');
  const [aiCount, setAiCount] = useState(DAILY_AI_LIMIT);
  const [aiSuggestions, setAiSuggestions] = useState<BannerSuggestion[]>([]);
  const [listFilter, setListFilter] = useState<BannerScheduleFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | string>('all');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<StandardListViewMode>('list');
  const isMobile = useIsMobile();
  const layoutMode: StandardListViewMode = isMobile ? 'grid' : viewMode;

  const bannersQuery = useQuery({
    queryKey: settingsOrgBannersKey(orgRef),
    queryFn: () => getOrganisationBanners(client, orgRef),
    enabled,
  });

  const liveAppQuery = useQuery({
    queryKey: ['shop', 'banners', 'live'],
    queryFn: () => getShopBanners(client),
    enabled,
    staleTime: 1000 * 60,
  });

  const banners = bannersQuery.data?.banners ?? [];
  const aiGeneratedToday = bannersQuery.data?.aiGeneratedToday ?? 0;
  const liveInAppUids = bannersQuery.data?.liveInAppUids ?? [];
  const aiRemaining = Math.max(0, DAILY_AI_LIMIT - aiGeneratedToday);

  useEffect(() => {
    setDraftActiveUids(liveInAppUids);
  }, [liveInAppUids.join(',')]);

  const invalidateBanners = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: settingsOrgBannersKey(orgRef) }),
      queryClient.invalidateQueries({ queryKey: ['shop', 'banners', 'live'] }),
    ]);
  };

  const saveMut = useMutation({
    mutationFn: async () => {
      const validationError = validateBannerForm(form);
      if (validationError) throw new Error(validationError);
      if (editingUid === 'new') {
        return postOrganisationBanner(client, orgRef, form);
      }
      if (typeof editingUid === 'number') {
        return patchOrganisationBanner(client, orgRef, editingUid, form);
      }
      throw new Error('No banner selected');
    },
    onSuccess: async (result) => {
      toast.success(result.message);
      await invalidateBanners();
      setEditingUid(null);
    },
    onError: (error: Error) => toast.error(error.message || 'Failed to save banner'),
  });

  const publishMut = useMutation({
    mutationFn: ({ uid, isPublished }: { uid: number; isPublished: boolean }) =>
      patchOrganisationBanner(client, orgRef, uid, { isPublished }),
    onSuccess: async (result) => {
      toast.success(result.message);
      await invalidateBanners();
    },
    onError: () => toast.error('Failed to update publish status'),
  });

  const deleteMut = useMutation({
    mutationFn: (uid: number) => deleteOrganisationBanner(client, orgRef, uid),
    onSuccess: async (result, uid) => {
      toast.success(result.message);
      await invalidateBanners();
      if (editingUid === uid) setEditingUid(null);
      setDeleteUid(null);
      setDraftActiveUids((prev) => prev.filter((id) => id !== uid));
    },
    onError: () => toast.error('Failed to delete banner'),
  });

  const activeMut = useMutation({
    mutationFn: (uids: number[]) => patchActiveOrganisationBanners(client, orgRef, { uids }),
    onSuccess: async (result) => {
      toast.success(result.message);
      setDraftActiveUids(result.liveInAppUids);
      await invalidateBanners();
    },
    onError: () => toast.error('Failed to update active carousel'),
  });

  const previewAiMut = useMutation({
    mutationFn: () =>
      postPreviewOrganisationBanners(client, orgRef, {
        count: Math.min(aiCount, aiRemaining || aiCount),
        theme: aiTheme,
      }),
    onSuccess: (result) => {
      if (result.suggestions.length === 0) {
        toast.error(result.message || 'No suggestions generated');
        return;
      }
      setAiSuggestions(
        result.suggestions.map((s) => ({ ...s, selected: true }))
      );
      toast.success(result.message);
    },
    onError: () => toast.error('Failed to generate AI previews'),
  });

  const confirmAiMut = useMutation({
    mutationFn: () => {
      const selected = aiSuggestions.filter((s) => s.selected);
      if (selected.length === 0) throw new Error('Select at least one banner to save');
      return postConfirmOrganisationBanners(client, orgRef, { suggestions: selected });
    },
    onSuccess: async (result) => {
      toast.success(result.message);
      await invalidateBanners();
      setAiDialogOpen(false);
      setAiSuggestions([]);
    },
    onError: (error: Error) => toast.error(error.message || 'Failed to save AI banners'),
  });

  const liveInAppSet = useMemo(() => new Set(draftActiveUids), [draftActiveUids]);

  const publishedBanners = useMemo(
    () => banners.filter((b) => b.isPublished),
    [banners]
  );

  const bannersAvailableToAdd = useMemo(
    () => publishedBanners.filter((banner) => !liveInAppSet.has(banner.uid)),
    [publishedBanners, liveInAppSet]
  );

  const filteredBanners = useMemo(() => {
    return banners.filter((banner) => {
      if (listFilter !== 'all' && getBannerScheduleStatus(banner) !== listFilter) return false;
      if (categoryFilter !== 'all' && banner.category !== categoryFilter) return false;
      const query = search.trim().toLowerCase();
      if (!query) return true;
      return `${banner.title} ${banner.subtitle} ${banner.description} ${banner.category}`
        .toLowerCase()
        .includes(query);
    });
  }, [banners, categoryFilter, listFilter, search]);

  const { page, pageSize, total, totalPages, pageItems, setPage, handlePageSizeChange } =
    useStandardListPagination({
      items: filteredBanners,
      storageKey: PAGE_SIZE_KEY,
      resetKey: `${search}|${listFilter}|${categoryFilter}`,
    });

  const activeDirty = useMemo(() => {
    if (draftActiveUids.length !== liveInAppUids.length) return true;
    return draftActiveUids.some((uid, i) => uid !== liveInAppUids[i]);
  }, [draftActiveUids, liveInAppUids]);

  if (ready && !canManage) {
    return <FeatureDenied title={t('pages.banners.title')} />;
  }

  function startCreate() {
    setForm(emptyBannerBody());
    setEditingUid('new');
  }

  function startEdit(record: OrganisationBannerRecord) {
    setForm(recordToForm(record));
    setEditingUid(record.uid);
  }

  function openFormPreview() {
    const validationError = validateBannerForm(form);
    if (validationError) {
      toast.error(validationError);
      return;
    }
    setPreviewBanner(formToPreviewRecord(form, typeof editingUid === 'number' ? editingUid : 0));
  }

  function liveAppRank(uid: number): number | null {
    const index = draftActiveUids.indexOf(uid);
    return index >= 0 ? index + 1 : null;
  }

  function toggleActive(uid: number) {
    setDraftActiveUids((prev) => {
      if (prev.includes(uid)) {
        return prev.filter((id) => id !== uid);
      }
      return [...prev, uid];
    });
  }

  function moveSlot(slotIndex: number, direction: -1 | 1) {
    setDraftActiveUids((prev) => {
      const nextIndex = slotIndex + direction;
      if (nextIndex < 0 || nextIndex >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(slotIndex, 1);
      next.splice(nextIndex, 0, moved);
      return next;
    });
  }

  function removeSlot(slotIndex: number) {
    setDraftActiveUids((prev) => prev.filter((_, index) => index !== slotIndex));
  }

  function appendBanner(uid: string) {
    const bannerUid = Number(uid);
    if (!Number.isFinite(bannerUid)) return;
    setDraftActiveUids((prev) => (prev.includes(bannerUid) ? prev : [...prev, bannerUid]));
  }

  function openAiDialog() {
    setAiTheme('sales');
    setAiCount(Math.max(1, aiRemaining));
    setAiSuggestions([]);
    setAiDialogOpen(true);
  }

  function updateSuggestion(index: number, patch: Partial<BannerSuggestion>) {
    setAiSuggestions((prev) =>
      prev.map((s, i) => (i === index ? { ...s, ...patch } : s))
    );
  }

  return (
    <>
      <FeatureShell
        tourId="banners"
        title={t('pages.banners.title')}
        description={t('pages.banners.description')}
        actions={
          <>
            <Button
              compactMobile
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                void bannersQuery.refetch();
                void liveAppQuery.refetch();
              }}
              disabled={bannersQuery.isFetching}
              aria-label="Refresh"
            >
              <RefreshCw
                className={cn(COMPACT_MOBILE_ICON_CLASS, bannersQuery.isFetching && 'animate-spin')}
                aria-hidden
              />
              <CompactMobileLabel>Refresh</CompactMobileLabel>
            </Button>
            <Button
              compactMobile
              type="button"
              size="sm"
              variant="outline"
              onClick={openAiDialog}
              disabled={aiRemaining <= 0}
              aria-label="Generate with AI"
            >
              <Sparkles className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
              <CompactMobileLabel>Generate with AI</CompactMobileLabel>
            </Button>
            <Button compactMobile type="button" size="sm" onClick={startCreate} aria-label="New banner">
              <Plus className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
              <CompactMobileLabel>New banner</CompactMobileLabel>
            </Button>
          </>
        }
        filters={
          <>
            <Select
              value={listFilter}
              onValueChange={(value) => {
                if (BANNER_SCHEDULE_FILTERS.includes(value as BannerScheduleFilter)) {
                  setListFilter(value as BannerScheduleFilter);
                }
              }}
            >
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Schedule" />
              </SelectTrigger>
              <SelectContent>
                {BANNER_SCHEDULE_FILTERS.map((filter) => (
                  <SelectItem key={filter} value={filter}>
                    {bannerScheduleFilterLabel(filter)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={categoryFilter}
              onValueChange={setCategoryFilter}
            >
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {BANNER_CATEGORIES.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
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
              placeholder="Search banners"
              aria-label="Search banners"
              className={`${filterToolbarSearchInputClassName} pl-8`}
            />
          </div>
        }
        isLoading={!ready || bannersQuery.isLoading}
        isError={bannersQuery.isError}
        error={bannersQuery.error}
        onRetry={() => void bannersQuery.refetch()}
        isEmpty={filteredBanners.length === 0 && editingUid == null}
        emptyMessage="No banners yet. Generate AI suggestions or create one manually."
      >
        <div className="space-y-3 rounded-lg border border-border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Smartphone className="size-4 text-muted-foreground" />
              <h3 className="text-sm font-medium">Active carousel (mobile app)</h3>
              <Badge variant="outline">{draftActiveUids.length} active</Badge>
              <span className="text-xs text-muted-foreground">
                AI saved today: {aiGeneratedToday}/{DAILY_AI_LIMIT}
              </span>
            </div>
            {activeDirty ? (
              <Button
                type="button"
                size="sm"
                onClick={() => activeMut.mutate(draftActiveUids)}
                disabled={activeMut.isPending}
              >
                <Save className="mr-2 size-4" />
                {activeMut.isPending ? 'Saving…' : 'Save active selection'}
              </Button>
            ) : null}
          </div>
          <p className="text-xs text-muted-foreground">
            Add published banners in play order. Position 1 appears first in Home and Sales.
          </p>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {draftActiveUids.map((uid, slotIndex) => {
              const banner = banners.find((b) => b.uid === uid);
              const slotStatus = banner ? getBannerScheduleStatus(banner) : null;
              return (
                <Card key={uid} className="w-52 shrink-0 overflow-hidden">
                  <div className="flex items-center justify-between gap-1 border-b bg-muted/40 px-2 py-1">
                    <Badge className="bg-violet-600">#{slotIndex + 1}</Badge>
                    <div className="flex items-center gap-0.5">
                      {slotStatus ? scheduleStatusBadge(slotStatus) : null}
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-6"
                        aria-label={`Remove banner ${slotIndex + 1}`}
                        onClick={() => removeSlot(slotIndex)}
                      >
                        <X className="size-3" />
                      </Button>
                    </div>
                  </div>
                  {banner?.image ? (
                    // eslint-disable-next-line @next/next/no-img-element -- banner CDN URLs
                    <img src={banner.image} alt="" className="h-20 w-full object-cover" />
                  ) : (
                    <div className="flex h-20 items-center justify-center bg-muted text-xs text-muted-foreground">
                      Missing banner
                    </div>
                  )}
                  <div className="space-y-2 p-2">
                    <p className="line-clamp-2 text-xs font-medium">
                      {banner?.title ?? `Banner #${uid}`}
                    </p>
                    {banner ? (
                      <p className="line-clamp-2 text-[11px] text-muted-foreground">
                        {getBannerScheduleLabel(banner)}
                      </p>
                    ) : null}
                    <div className="flex gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 flex-1 px-2"
                        disabled={slotIndex === 0}
                        aria-label={`Move banner ${slotIndex + 1} earlier`}
                        onClick={() => moveSlot(slotIndex, -1)}
                      >
                        <ChevronLeft className="size-3" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 flex-1 px-2"
                        disabled={slotIndex === draftActiveUids.length - 1}
                        aria-label={`Move banner ${slotIndex + 1} later`}
                        onClick={() => moveSlot(slotIndex, 1)}
                      >
                        <ChevronRight className="size-3" />
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
            <Card className="flex w-52 shrink-0 flex-col justify-between overflow-hidden">
              <div className="flex items-center gap-1 border-b bg-muted/40 px-2 py-1">
                <Badge variant="outline">Add</Badge>
              </div>
              <div className="flex flex-1 flex-col justify-center gap-2 p-3">
                <Select
                  key={draftActiveUids.join(',') || 'none'}
                  onValueChange={appendBanner}
                  disabled={bannersAvailableToAdd.length === 0}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue
                      placeholder={
                        bannersAvailableToAdd.length === 0 ? 'All published added' : 'Add banner'
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {bannersAvailableToAdd.map((banner) => {
                      const status = getBannerScheduleStatus(banner);
                      return (
                        <SelectItem key={banner.uid} value={String(banner.uid)}>
                          {banner.title} ({bannerScheduleStatusLabel(status)})
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
            </Card>
          </div>
        </div>

        {layoutMode === 'list' ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-14" />
                <TableHead>Title</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Schedule</TableHead>
                <TableHead>Published</TableHead>
                <TableHead>Carousel</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageItems.map((banner) => {
                const rank = liveAppRank(banner.uid);
                const isActive = liveInAppSet.has(banner.uid);
                const status = getBannerScheduleStatus(banner);
                return (
                  <TableRow key={banner.uid}>
                    <TableCell>
                      {banner.image ? (
                        // eslint-disable-next-line @next/next/no-img-element -- banner CDN URLs
                        <img
                          src={banner.image}
                          alt=""
                          className="size-10 rounded-md border border-border object-cover bg-muted"
                        />
                      ) : (
                        <span className="flex size-10 items-center justify-center rounded-md border border-border bg-muted">
                          <ImageIcon className="size-4 text-muted-foreground" aria-hidden />
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="min-w-0">
                        <p className="font-medium text-foreground">{banner.title}</p>
                        <p className="truncate text-xs text-muted-foreground">{banner.subtitle}</p>
                        {banner.isAiGenerated ? (
                          <Badge variant="secondary" className="mt-1">AI generated</Badge>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{banner.category}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        {scheduleStatusBadge(status)}
                        <p className="text-xs text-muted-foreground">{getBannerScheduleLabel(banner)}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          id={`publish-${banner.uid}`}
                          checked={banner.isPublished}
                          disabled={publishMut.isPending}
                          onCheckedChange={(checked) =>
                            publishMut.mutate({ uid: banner.uid, isPublished: checked })
                          }
                        />
                        <Label htmlFor={`publish-${banner.uid}`} className="text-xs">
                          Published
                        </Label>
                      </div>
                    </TableCell>
                    <TableCell>
                      {isActive && rank ? carouselSlotBadge(status, rank) : (
                        banner.isPublished ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs"
                            onClick={() => toggleActive(banner.uid)}
                          >
                            Add to carousel
                          </Button>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )
                      )}
                      {isActive ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="mt-1 h-7 text-xs"
                          onClick={() => toggleActive(banner.uid)}
                        >
                          Remove
                        </Button>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex flex-wrap justify-end gap-2">
                        <Button type="button" size="sm" variant="outline" onClick={() => setPreviewBanner(banner)}>
                          <Eye className="mr-2 size-4" />
                          Preview
                        </Button>
                        <Button type="button" size="sm" variant="outline" onClick={() => startEdit(banner)}>
                          Edit
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => setDeleteUid(banner.uid)}
                          disabled={deleteMut.isPending}
                        >
                          <Trash2 className="mr-2 size-4" />
                          Delete
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        ) : (
          <StandardEntityGrid dataTour="banners-grid">
            {pageItems.map((banner) => {
              const status = getBannerScheduleStatus(banner);
              const rank = liveAppRank(banner.uid);
              const isActive = liveInAppSet.has(banner.uid);
              return (
                <StandardEntityCard key={banner.uid} onClick={() => startEdit(banner)}>
                  {banner.image ? (
                    // eslint-disable-next-line @next/next/no-img-element -- banner CDN URLs
                    <img
                      src={banner.image}
                      alt=""
                      className="h-36 w-full rounded-md border border-border object-cover bg-muted"
                    />
                  ) : (
                    <div className="flex h-36 w-full items-center justify-center rounded-md border border-border bg-muted">
                      <ImageIcon className="size-8 text-muted-foreground" aria-hidden />
                    </div>
                  )}
                  <div className="min-w-0 space-y-1">
                    <p className="truncate font-medium text-foreground">{banner.title}</p>
                    <div className="flex flex-wrap gap-1">
                      {scheduleStatusBadge(status)}
                      <Badge variant="outline">{banner.category}</Badge>
                      {isActive && rank ? carouselSlotBadge(status, rank) : null}
                    </div>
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
          isFetching={bannersQuery.isFetching && !bannersQuery.isLoading}
          onPageChange={setPage}
          onPageSizeChange={handlePageSizeChange}
          dataTour="banners-pagination"
          className="rounded-lg border border-border"
        />
      </FeatureShell>

      <BannerFormDialog
        open={editingUid !== null}
        onOpenChange={(open) => {
          if (!open) setEditingUid(null);
        }}
        isNew={editingUid === 'new'}
        form={form}
        setForm={setForm}
        client={client}
        isPending={saveMut.isPending}
        onSave={() => saveMut.mutate()}
        onPreview={openFormPreview}
      />

      {/* Saved / form preview dialog — phone width, matching the app carousel and detail modal */}
      <Dialog open={Boolean(previewBanner)} onOpenChange={(open) => !open && setPreviewBanner(null)}>
        <DialogContent className="max-h-[90vh] w-[90vw] max-w-[90vw] overflow-y-auto md:w-[390px] md:max-w-[390px]">
          <DialogHeader>
            <DialogTitle>Mobile preview</DialogTitle>
            <DialogDescription>
              Phone-sized carousel and tap dialog, the size reps see in the app.
            </DialogDescription>
          </DialogHeader>
          {previewBanner?.image ? (
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">
                Carousel preview (image only in app)
              </p>
              <div className="h-[336px] w-full overflow-hidden rounded-xl bg-muted">
                <img
                  src={previewBanner.image}
                  alt=""
                  className="size-full object-cover object-center"
                />
              </div>
            </div>
          ) : null}
          {previewBanner ? (
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">Dialog preview</p>
              <div className="rounded-2xl bg-black/70 p-3">
                <div className="mx-auto flex h-[min(80dvh,675px)] w-[92%] flex-col overflow-y-auto rounded-2xl bg-background shadow-md">
                  {previewBanner.image ? (
                    <div className="w-full shrink-0 bg-muted">
                      <img
                        src={previewBanner.image}
                        alt=""
                        className="h-auto w-full object-contain object-center"
                      />
                    </div>
                  ) : null}
                  <div className="space-y-2 px-5 pt-5 pb-7">
                    {previewBanner.category ? (
                      <Badge variant="secondary" className="capitalize">
                        {previewBanner.category}
                      </Badge>
                    ) : null}
                    <p className="text-xl font-bold leading-tight">{previewBanner.title}</p>
                    {previewBanner.subtitle ? (
                      <p className="text-base text-muted-foreground">{previewBanner.subtitle}</p>
                    ) : null}
                    {previewBanner.description ? (
                      <p className="text-sm leading-6 text-muted-foreground">
                        {previewBanner.description}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          ) : null}
          {previewBanner ? (
            <div className="space-y-2 border-t pt-3">
              <p className="text-xs text-muted-foreground">{getBannerScheduleLabel(previewBanner)}</p>
              <div className="flex flex-wrap gap-2">
                {scheduleStatusBadge(getBannerScheduleStatus(previewBanner))}
                {previewBanner.uid > 0 && liveInAppSet.has(previewBanner.uid) ? (
                  carouselSlotBadge(
                    getBannerScheduleStatus(previewBanner),
                    liveAppRank(previewBanner.uid) ?? 1
                  )
                ) : null}
                <Badge variant="outline">{previewBanner.category}</Badge>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* AI preview & confirm dialog */}
      <Dialog open={aiDialogOpen} onOpenChange={setAiDialogOpen}>
        <DialogContent className="max-h-[90vh] w-[90vw] max-w-[90vw] overflow-y-auto md:w-[80vw] md:max-w-[80vw]">
          <DialogHeader>
            <DialogTitle>Generate banners with AI</DialogTitle>
            <DialogDescription>
              Preview suggestions before saving. Only confirmed banners count toward the daily limit ({aiRemaining} remaining today).
            </DialogDescription>
            <p className="rounded-md border border-border bg-muted/50 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
              Content is AI-generated. Review and edit all suggestions before saving — accuracy is not guaranteed.
            </p>
          </DialogHeader>

          {aiSuggestions.length === 0 ? (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Theme</Label>
                <Input
                  value={aiTheme}
                  onChange={(e) => setAiTheme(e.target.value)}
                  placeholder="e.g. Sales, product launch, end-of-quarter push"
                />
              </div>
              <div className="space-y-2">
                <Label>Count</Label>
                <Select value={String(aiCount)} onValueChange={(v) => setAiCount(Number(v))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: Math.max(1, aiRemaining) }).map((_, i) => (
                      <SelectItem key={i + 1} value={String(i + 1)}>
                        {i + 1}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {aiSuggestions.map((suggestion, index) => (
                <Card key={index} className="p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <Checkbox
                      id={`ai-select-${index}`}
                      checked={suggestion.selected ?? false}
                      onCheckedChange={(checked) =>
                        updateSuggestion(index, { selected: checked === true })
                      }
                    />
                    <Label htmlFor={`ai-select-${index}`} className="text-sm font-medium">
                      Include banner #{index + 1}
                    </Label>
                    <Badge variant="secondary">AI generated</Badge>
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    {suggestion.image ? (
                      <img src={suggestion.image} alt="" className="h-24 w-full rounded-md border object-cover" />
                    ) : null}
                    <div className="space-y-2">
                      <Input
                        value={suggestion.title}
                        onChange={(e) => updateSuggestion(index, { title: e.target.value })}
                        placeholder="Title"
                      />
                      <Input
                        value={suggestion.subtitle}
                        onChange={(e) => updateSuggestion(index, { subtitle: e.target.value })}
                        placeholder="Subtitle"
                      />
                      <Select
                        value={suggestion.category}
                        onValueChange={(v) => updateSuggestion(index, { category: v })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {BANNER_CATEGORIES.map((c) => (
                            <SelectItem key={c.value} value={c.value}>
                              {c.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <Textarea
                    className="mt-2"
                    rows={2}
                    value={suggestion.description}
                    onChange={(e) => updateSuggestion(index, { description: e.target.value })}
                    placeholder="Description"
                  />
                </Card>
              ))}
            </div>
          )}

          <DialogFooter className="flex flex-row justify-end gap-2 sm:justify-end">
            {aiSuggestions.length > 0 ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAiSuggestions([])}
                >
                  <X className="mr-2 size-4" />
                  Back
                </Button>
                <Button
                  type="button"
                  onClick={() => confirmAiMut.mutate()}
                  disabled={confirmAiMut.isPending || aiSuggestions.filter((s) => s.selected).length === 0}
                  className="bg-violet-600 text-white hover:bg-violet-700"
                >
                  {confirmAiMut.isPending
                    ? 'Saving…'
                    : `Save selected (${aiSuggestions.filter((s) => s.selected).length})`}
                </Button>
              </>
            ) : (
              <>
                <Button type="button" variant="cancel" onClick={() => setAiDialogOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={() => previewAiMut.mutate()}
                  disabled={previewAiMut.isPending || aiRemaining <= 0}
                >
                  <Sparkles className="mr-2 size-4" />
                  {previewAiMut.isPending ? 'Generating…' : 'Generate preview'}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteUid !== null} onOpenChange={(open) => !open && setDeleteUid(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete banner?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the banner from the mobile app carousel. You can create a new one at any time.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => deleteUid !== null && deleteMut.mutate(deleteUid)}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
