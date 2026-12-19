'use client';

import { useTranslation } from 'react-i18next';
import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@clerk/nextjs';
import { orgRangeIsoFromUtcCalendarStoredRange, utcDateFromYmd } from '@/lib/utils/overview-daily-summary';
import {
  useCheckIns,
  useCheckInStatus,
  useCheckInMutation,
  useSearchableUsersList,
  useBranches,
  useTokenReady,
  useSessionSync,
} from '@/api/hooks';
import type { MethodOfContact } from '@/api/types/visits';
import { exportVisits, mapCheckInsFromApi } from '@/lib/utils/visits-export';
import { activityChannelFilterLabel } from '@/lib/activity-channel';
import { Button } from '@/components/ui/button';
import {
  COMPACT_MOBILE_ICON_CLASS,
  CompactMobileLabel,
} from '@/lib/compact-mobile-action';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  DetailDialogCloseButton,
  DETAIL_DIALOG_SMALL_CONTENT_CLASS,
} from '@/components/detail-dialog/detail-dialog-primitives';
import { Download, MapPin, Phone, MessageCircle, Mail, MoreHorizontal } from 'lucide-react';
import { Loader2Icon } from '@/lib/icons';
import { VisitsTable } from '@/components/visits-table/visits-table';
import { VisitHistoryToolbar } from '@/components/visits-table/visit-history-toolbar';
import {
  filterVisitCheckIns,
  getSortedUniqueBusinessTypes,
  getSortedUniqueRegions,
} from '@/lib/utils/visit-history-filters';
import { METHOD_OPTIONS, TYPE_OF_BUSINESS_OPTIONS } from '@/lib/visit-form-utils';
import { useVisitsStore } from '@/store/visits-store';
import { appPageMainClass } from '@/lib/page-shell';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';
import {
  VisitsListPagination,
  readStoredVisitsPageSize,
  VISITS_PAGE_SIZE_STORAGE_KEY,
  type VisitsPageSize,
} from './components/visits-list-pagination';
import { buildCheckInPayload } from '@/lib/check-in-utils';
import { EndVisitDialog } from '@/components/visits/end-visit-dialog';

function getVisitMethodIcon(method: string | null | undefined) {
  if (!method) return MapPin;
  const m = method.toLowerCase();
  if (m === 'telephone') return Phone;
  if (m === 'whatsapp') return MessageCircle;
  if (m === 'email') return Mail;
  return MapPin;
}

export function VisitsContent() {
  const { t } = useTranslation('screens');
  const { isLoaded: authLoaded } = useAuth();
  const { isTokenReady } = useTokenReady();
  useSessionSync();

  const {
    startDate,
    endDate,
    useAllTime,
    selectedRegion,
    activityChannel,
    selectedBusinessType,
    selectedUserUid,
    searchQuery,
    methodModalOpen,
    setMethodModalOpen,
    endVisitOpen,
    setEndVisitOpen,
    selectedMethod,
    setSelectedMethod,
    setSelectedUserUid,
    setStartDate,
    setEndDate,
    setUseAllTime,
    setSearchQuery,
  } = useVisitsStore();

  const searchParams = useSearchParams();

  useEffect(() => {
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    const userUid = searchParams.get('userUid');
    const q = searchParams.get('q');
    const ymd = /^\d{4}-\d{2}-\d{2}$/;
    if (from && ymd.test(from)) {
      setStartDate(utcDateFromYmd(from));
      setUseAllTime(false);
    }
    if (to && ymd.test(to)) {
      setEndDate(utcDateFromYmd(to));
      setUseAllTime(false);
    }
    if (userUid) setSelectedUserUid(userUid);
    if (q) setSearchQuery(q);
  }, [searchParams, setStartDate, setEndDate, setUseAllTime, setSelectedUserUid, setSearchQuery]);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<VisitsPageSize>(() => readStoredVisitsPageSize());
  const mounted = authLoaded && isTokenReady;

  const {
    users: pickerUsers,
    baseUsers: usersList,
    searchQuery: userSearchQuery,
    setSearchQuery: setUserSearchQuery,
    isSearchLoading: isUserSearchLoading,
    bindUidChange,
  } = useSearchableUsersList({ limit: 200, enabled: mounted });
  const handleSelectedUserUidChange = bindUidChange((uid: string) => {
    setSelectedUserUid(uid === 'all' ? '' : uid);
  });
  const branchesQuery = useBranches({ enabled: mounted });

  const checkInsDateRange = useMemo(
    () =>
      useAllTime ? null : orgRangeIsoFromUtcCalendarStoredRange(startDate, endDate),
    [useAllTime, startDate, endDate]
  );

  const statusQuery = useCheckInStatus({ enabled: mounted });
  const checkInsQuery = useCheckIns(
    {
      ...(checkInsDateRange ?? {}),
      ...(selectedUserUid ? { userUid: selectedUserUid } : {}),
    },
    { enabled: mounted }
  );
  const checkInMutation = useCheckInMutation();

  const checkedIn = statusQuery.data?.checkedIn === true;
  const checkIns = useMemo(
    () =>
      mapCheckInsFromApi(
        checkInsQuery.data?.checkIns ?? [],
        usersList,
        branchesQuery.data ?? []
      ),
    [checkInsQuery.data, usersList, branchesQuery.data]
  );

  const uniqueRegions = useMemo(() => getSortedUniqueRegions(checkIns), [checkIns]);

  const businessTypeLabelMap = useMemo(
    () => new Map(TYPE_OF_BUSINESS_OPTIONS.map((o) => [o.value, o.label])),
    []
  );
  const businessTypeIconMap = useMemo(() => {
    const m = new Map(TYPE_OF_BUSINESS_OPTIONS.map((o) => [o.value, o.icon]));
    m.set('Not set', MoreHorizontal);
    return m;
  }, []);

  const uniqueBusinessTypes = useMemo(() => getSortedUniqueBusinessTypes(checkIns), [checkIns]);

  const filteredCheckIns = useMemo(
    () =>
      filterVisitCheckIns(checkIns, {
        selectedRegion,
        selectedBusinessType,
        searchQuery,
        activityChannel,
      }),
    [checkIns, searchQuery, selectedRegion, selectedBusinessType, activityChannel]
  );

  const total = filteredCheckIns.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / pageSize);
  const paginatedCheckIns = useMemo(
    () => filteredCheckIns.slice((page - 1) * pageSize, page * pageSize),
    [filteredCheckIns, page, pageSize]
  );

  useEffect(() => {
    setPage(1);
  }, [
    startDate,
    endDate,
    useAllTime,
    selectedRegion,
    activityChannel,
    selectedBusinessType,
    selectedUserUid,
    searchQuery,
    pageSize,
  ]);

  useEffect(() => {
    if (totalPages > 0 && page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  function handlePageSizeChange(size: VisitsPageSize) {
    setPageSize(size);
    try {
      localStorage.setItem(VISITS_PAGE_SIZE_STORAGE_KEY, String(size));
    } catch {
      /* ignore */
    }
  }

  const activeVisit = useMemo(
    () => checkIns.find((c) => !c.checkOutTime) ?? null,
    [checkIns]
  );

  const openMethodModal = () => setMethodModalOpen(true);
  const closeMethodModal = () => {
    setMethodModalOpen(false);
    setSelectedMethod(null);
  };

  const startVisit = async () => {
    if (!selectedMethod) {
      toast.error(t('visits.selectMethod'));
      return;
    }
    const payload = await buildCheckInPayload(selectedMethod);
    try {
      await checkInMutation.mutateAsync(payload);
      toast.success(t('visits.visitStarted'));
      closeMethodModal();
      statusQuery.refetch();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('visits.failedToStart'));
    }
  };

  const openEndVisit = () => setEndVisitOpen(true);

  const exportTitle = t('visits.exportTitle', { channel: activityChannelFilterLabel(activityChannel) });
  const exportDisabled = filteredCheckIns.length === 0;

  const endVisitLabel = t('visits.endVisit');
  const startVisitLabel = t('visits.startVisit');
  const exportLabel = t('actions.export');

  const visitActionButton = checkedIn ? (
    <Button
      compactMobile
      className={cn(
        'border-0 !rounded',
        'bg-red-600 text-white hover:bg-red-700',
        '[&_svg]:text-white focus-visible:ring-red-500/40'
      )}
      data-tour="visits-visit-action"
      onClick={openEndVisit}
      aria-label={endVisitLabel}
    >
      {(() => {
        const Icon = getVisitMethodIcon(activeVisit?.methodOfContact);
        return <Icon className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />;
      })()}
      <CompactMobileLabel>{endVisitLabel}</CompactMobileLabel>
    </Button>
  ) : (
    <Button
      compactMobile
      className={cn(
        'border-0 !rounded',
        'bg-violet-600 text-white hover:bg-violet-700',
        'dark:bg-violet-600 dark:text-white dark:hover:bg-violet-500',
        '[&_svg]:text-white focus-visible:ring-violet-500/40'
      )}
      data-tour="visits-visit-action"
      onClick={openMethodModal}
      aria-label={startVisitLabel}
    >
      <MapPin className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
      <CompactMobileLabel>{startVisitLabel}</CompactMobileLabel>
    </Button>
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <main className={cn(appPageMainClass, 'flex min-h-0 flex-1 flex-col overflow-hidden')}>
        <div className="mb-6 shrink-0" data-tour="visits-page-header">
          <h1 className="text-xl font-semibold text-foreground sm:text-2xl">{t('visits.title')}</h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            {t('visits.description')}
          </p>
        </div>

        <Dialog open={methodModalOpen} onOpenChange={(open) => !open && closeMethodModal()}>
          <DialogContent
            showCloseButton={false}
            className={DETAIL_DIALOG_SMALL_CONTENT_CLASS}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute top-4 right-4 z-10">
              <DetailDialogCloseButton />
            </div>
            <DialogHeader className="pr-24">
              <DialogTitle>{t('visits.startVisit')}</DialogTitle>
              <DialogDescription>{t('visits.chooseMethod')}</DialogDescription>
            </DialogHeader>
            <div className="grid gap-3 py-2">
              <p className="text-sm font-medium">{t('visits.methodOfVisit')}</p>
              <div className="grid grid-cols-2 gap-2">
                {METHOD_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <Button
                      key={opt.value}
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedMethod(opt.value as MethodOfContact)}
                      className={
                        selectedMethod === opt.value
                          ? 'border-purple-600 bg-purple-600 text-white hover:bg-purple-700 hover:text-white gap-2 rounded-md'
                          : 'gap-2 rounded-md'
                      }
                    >
                      <Icon className="size-4 shrink-0" />
                      {opt.label}
                    </Button>
                  );
                })}
              </div>
              <DialogFooter className="gap-3">
                <Button variant="cancel" className="rounded-full" onClick={closeMethodModal}>{t('actions.cancel')}</Button>
                <Button
                  variant="success"
                  className="rounded-full"
                  onClick={startVisit}
                  disabled={checkInMutation.isPending || !selectedMethod}
                >
                  {checkInMutation.isPending && <Loader2Icon className="size-4 animate-spin" />}
                  {t('visits.startVisit')}
                </Button>
              </DialogFooter>
            </div>
          </DialogContent>
        </Dialog>

        <EndVisitDialog
          open={endVisitOpen}
          onOpenChange={setEndVisitOpen}
          activeVisit={activeVisit}
          onSuccess={() => checkInsQuery.refetch()}
        />

        <VisitHistoryToolbar
          uniqueRegions={uniqueRegions}
          uniqueBusinessTypes={uniqueBusinessTypes}
          businessTypeLabelMap={businessTypeLabelMap}
          businessTypeIconMap={businessTypeIconMap}
          usersList={pickerUsers}
          branches={branchesQuery.data ?? []}
          sectionHeading={null}
          userSearchQuery={userSearchQuery}
          onUserSearchQueryChange={setUserSearchQuery}
          isUserSearchLoading={isUserSearchLoading}
          onUserUidChange={handleSelectedUserUidChange}
          extraActions={
            <>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    compactMobile
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={exportDisabled}
                    aria-label={exportLabel}
                  >
                    <Download className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
                    <CompactMobileLabel>{exportLabel}</CompactMobileLabel>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    disabled={exportDisabled}
                    onSelect={() =>
                      exportVisits(filteredCheckIns, 'csv', 'loro-visits', exportTitle)
                    }
                  >{t('actions.exportCsv')}</DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={exportDisabled}
                    onSelect={() =>
                      exportVisits(filteredCheckIns, 'pdf', 'loro-visits', exportTitle)
                    }
                  >{t('actions.exportPdf')}</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              {visitActionButton}
            </>
          }
        />
        <div
          data-tour="visits-history-content"
          className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-border bg-card"
        >
          <div className="min-h-0 flex-1 overflow-y-auto">
            <VisitsTable
              checkIns={paginatedCheckIns}
              isLoading={checkInsQuery.isLoading}
              emptyMessage={
                checkIns.length === 0
                  ? t('visits.empty')
                  : activityChannel === 'all'
                    ? t('visits.noActivityMatch')
                    : t('visits.noChannelMatch', { channel: activityChannelFilterLabel(activityChannel).toLowerCase() })
              }
              onVisitUpdated={() => checkInsQuery.refetch()}
            />
          </div>
          <VisitsListPagination
            page={page}
            totalPages={totalPages}
            total={total}
            pageSize={pageSize}
            isFetching={checkInsQuery.isFetching && !checkInsQuery.isLoading}
            onPageChange={setPage}
            onPageSizeChange={handlePageSizeChange}
          />
        </div>
      </main>
    </div>
  );
}
