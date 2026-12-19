'use client';

import { useTranslation } from 'react-i18next';
import { useMemo, useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  useLeads,
  useUnassignedLeads,
  useSearchableUsersList,
  useBranches,
  useDedupeLeadsMutation,
  useCheckInStatus,
  useLead,
} from '@/api/hooks';
import type { BranchListItem } from '@/api/types/branch';
import { useLeadsStore } from '@/store/leads-store';
import type { BulkEngageFilters, LeadListItem } from '@/api/types/leads';
import { Button } from '@/components/ui/button';
import { Megaphone, Plus, Phone } from 'lucide-react';
import toast from 'react-hot-toast';
import { appPageMainClass } from '@/lib/page-shell';
import { cn } from '@/lib/utils';
import {
  COMPACT_MOBILE_ICON_CLASS,
  CompactMobileLabel,
} from '@/lib/compact-mobile-action';
import {
  leadToEndVisitInitialForm,
  parseActiveCallFromStatus,
} from '@/lib/check-in-utils';
import { EndVisitDialog } from '@/components/visits/end-visit-dialog';
import {
  LeadsTable,
  type LeadActivityActorLookup,
  type LeadActivityActorProfile,
} from '@/components/leads-table/leads-table';
import { LeadsInboxView } from './components/leads-inbox-view';
import {
  LeadsListPagination,
  readStoredLeadsPageSize,
  LEADS_PAGE_SIZE_STORAGE_KEY,
  type LeadsPageSize,
} from './components/leads-list-pagination';
import { CreateLeadModal } from './components/create-lead-modal';
import { EngageLeadsDialog } from './components/engage-leads-dialog';
import { ImportLeadsModal } from './components/import-leads-modal';
import { ImportFromApifyModal } from './components/import-from-apify-modal';
import { LeadDetailDialog } from './components/lead-detail-dialog';
import { LeadsFiltersBar } from './components/leads-filters-bar';
import { formatUtcYmd } from '@/lib/utils/overview-daily-summary';
import { QueryErrorBanner } from '@/components/query-error-banner';
import { getQueryErrorMessage } from '@/lib/api/query-error';
import { useSessionStore } from '@/store/session-store';
import { canViewAllOrgLeads, canDedupeOrgLeads, leadEntryTypeToApiParam } from '@/lib/leads-scope';
import { getReportsDataScope } from '@/lib/access';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const SEARCH_DEBOUNCE_MS = 350;

export function LeadsContent() {
  const { t } = useTranslation('screens');
  const {
    startDate,
    endDate,
    useAllTime,
    selectedStatus,
    selectedSource,
    selectedEntryType,
    selectedTemperature,
    selectedPriority,
    selectedUserId,
    unassignedOnly,
    dateRangePopoverOpen,
    setDateRangePopoverOpen,
    setStartDate,
    setEndDate,
    setUseAllTime,
    resetDateRangeToDefault,
    setSelectedStatus,
    setSelectedSource,
    setSelectedEntryType,
    setSelectedTemperature,
    setSelectedPriority,
    setSelectedUserId,
    setSearchQuery,
    setUnassignedOnly,
  } = useLeadsStore();

  const [searchInput, setSearchInput] = useState(
    () => useLeadsStore.getState().searchQuery
  );
  const [debouncedSearch, setDebouncedSearch] = useState(() =>
    useLeadsStore.getState().searchQuery.trim()
  );

  useEffect(() => {
    const t = window.setTimeout(() => {
      const next = searchInput.trim();
      setDebouncedSearch(next);
      setSearchQuery(next);
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(t);
  }, [searchInput, setSearchQuery]);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<LeadsPageSize>(() => readStoredLeadsPageSize());

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [engageLeadsOpen, setEngageLeadsOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [apifyImportModalOpen, setApifyImportModalOpen] = useState(false);
  const [dedupeDialogOpen, setDedupeDialogOpen] = useState(false);
  const [leadDialogOpen, setLeadDialogOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<LeadListItem | null>(null);
  const [listEndCallOpen, setListEndCallOpen] = useState(false);
  const [listEndCallLead, setListEndCallLead] = useState<LeadListItem | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const leadFromQueryRaw = searchParams.get('lead');
  const leadFromQuery = leadFromQueryRaw ? Number.parseInt(leadFromQueryRaw, 10) : NaN;
  const deepLinkLeadUid = Number.isInteger(leadFromQuery) && leadFromQuery > 0 ? leadFromQuery : null;
  const deepLinkLeadQuery = useLead(deepLinkLeadUid, {
    enabled: deepLinkLeadUid != null,
  });

  useEffect(() => {
    const linked = deepLinkLeadQuery.data?.lead;
    if (!linked || deepLinkLeadUid == null) return;
    setSelectedLead(linked);
    setLeadDialogOpen(true);
  }, [deepLinkLeadQuery.data?.lead, deepLinkLeadUid]);

  const checkInStatusQuery = useCheckInStatus({ enabled: true });
  const { hasActiveCall, activeCallLeadUid, activeCheckInMethod } =
    parseActiveCallFromStatus(checkInStatusQuery.data);

  const {
    users,
    baseUsers,
    searchQuery: userSearchQuery,
    setSearchQuery: setUserSearchQuery,
    isSearchLoading: isUserSearchLoading,
    bindUidChange,
  } = useSearchableUsersList({ limit: 100 });
  const { data: branches = [] } = useBranches();

  const onLeadsRangeChange = useCallback(
    (range: { start: Date; end: Date }) => {
      setStartDate(range.start);
      setEndDate(range.end);
      setUseAllTime(false);
    },
    [setStartDate, setEndDate, setUseAllTime]
  );

  const activityActorLookup = useMemo<LeadActivityActorLookup>(() => {
    const byUid = new Map<number, LeadActivityActorProfile>();
    const byClerkId = new Map<string, LeadActivityActorProfile>();
    for (const u of baseUsers) {
      const row: LeadActivityActorProfile = {
        name: u.name,
        surname: u.surname,
        photoURL: u.photoURL ?? null,
        avatar: u.avatar ?? null,
      };
      byUid.set(u.uid, row);
      const cid = typeof u.clerkUserId === 'string' ? u.clerkUserId.trim() : '';
      if (cid) byClerkId.set(cid, row);
    }
    return { byUid, byClerkId };
  }, [baseUsers]);

  const profile = useSessionStore((s) => s.profileData);
  const canViewAll = useMemo(
    () => canViewAllOrgLeads(profile?.accessLevel ?? profile?.role),
    [profile?.accessLevel, profile?.role]
  );
  const seesTeamLeads = useMemo(
    () => getReportsDataScope(profile?.accessLevel ?? profile?.role, profile) === 'team',
    [profile]
  );
  const canDedupe = useMemo(
    () => canDedupeOrgLeads(profile?.accessLevel, profile?.role),
    [profile?.accessLevel, profile?.role]
  );

  const dedupeMutation = useDedupeLeadsMutation();
  /** Admin/owner: whole organisation. Team managers: their team. Everyone else: own leads. */
  const listScope: 'me' | 'all' = canViewAll || seesTeamLeads ? 'all' : 'me';

  const sharedListFilters = {
    ...(useAllTime
      ? {}
      : {
          startDate: formatUtcYmd(startDate),
          endDate: formatUtcYmd(endDate),
        }),
    ...(selectedStatus && selectedStatus !== 'all' ? { status: selectedStatus } : {}),
    ...(selectedSource && selectedSource !== 'all' ? { source: selectedSource } : {}),
    ...(leadEntryTypeToApiParam(selectedEntryType)
      ? { entryType: leadEntryTypeToApiParam(selectedEntryType) }
      : {}),
    ...(selectedTemperature && selectedTemperature !== 'all'
      ? { temperature: selectedTemperature }
      : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
  };

  const leadsParams = {
    page,
    limit: pageSize,
    scope: listScope,
    ...sharedListFilters,
    ...(selectedPriority && selectedPriority !== 'all'
      ? { priority: selectedPriority }
      : {}),
    ...(listScope === 'all' &&
    !unassignedOnly &&
    selectedUserId &&
    selectedUserId !== 'all' &&
    !Number.isNaN(Number(selectedUserId))
      ? { ownerId: Number(selectedUserId) }
      : {}),
  };

  const unassignedParams = {
    page,
    limit: pageSize,
    scope: listScope,
    ...sharedListFilters,
  };

  const engageFilters = useMemo<BulkEngageFilters>(() => {
    const ownerId =
      !unassignedOnly &&
      selectedUserId &&
      selectedUserId !== 'all' &&
      !Number.isNaN(Number(selectedUserId))
        ? Number(selectedUserId)
        : undefined;
    return {
      ...sharedListFilters,
      ...(!unassignedOnly && selectedPriority && selectedPriority !== 'all'
        ? { priority: selectedPriority }
        : {}),
      ...(ownerId != null ? { ownerId } : {}),
      ...(unassignedOnly ? { unassignedOnly: true } : {}),
    };
  }, [
    sharedListFilters,
    unassignedOnly,
    selectedPriority,
    selectedUserId,
  ]);

  useEffect(() => {
    setPage(1);
  }, [
    debouncedSearch,
    useAllTime,
    startDate,
    endDate,
    selectedStatus,
    selectedSource,
    selectedEntryType,
    selectedTemperature,
    selectedPriority,
    selectedUserId,
    listScope,
    pageSize,
    unassignedOnly,
  ]);

  const leadsQuery = useLeads(leadsParams, {
    skipErrorToast: true,
    enabled: !unassignedOnly,
  });
  const unassignedQuery = useUnassignedLeads(unassignedParams, {
    skipErrorToast: true,
    enabled: unassignedOnly,
  });

  const activeQuery = unassignedOnly ? unassignedQuery : leadsQuery;

  const leads = activeQuery.data?.data ?? [];
  const listMeta = activeQuery.data?.meta;
  const total = listMeta?.total ?? 0;
  const totalPages = listMeta?.totalPages ?? 0;

  const listLoading = activeQuery.isLoading;

  const refetchLeads = () => {
    void activeQuery.refetch();
  };

  const listError = activeQuery.isError ? activeQuery.error : null;

  const activeCallLead = useMemo(() => {
    if (activeCallLeadUid == null) return null;
    return leads.find((l) => l.uid === activeCallLeadUid) ?? null;
  }, [leads, activeCallLeadUid]);

  const activeCallLeadName =
    activeCallLead?.name?.trim() ||
    activeCallLead?.companyName?.trim() ||
    (activeCallLeadUid != null ? `Lead #${activeCallLeadUid}` : '');

  const endCallLeadForForm = listEndCallLead ?? activeCallLead;

  const listEndCallInitialForm = useMemo(
    () => (endCallLeadForForm ? leadToEndVisitInitialForm(endCallLeadForForm) : undefined),
    [
      endCallLeadForForm?.uid,
      endCallLeadForForm?.name,
      endCallLeadForForm?.phone,
      endCallLeadForForm?.secondaryPhoneNumber,
      endCallLeadForForm?.email,
      endCallLeadForForm?.companyName,
    ],
  );

  const endCallActiveVisit = useMemo(
    () => ({
      methodOfContact: activeCheckInMethod ?? 'Telephone',
      buildingType:
        typeof checkInStatusQuery.data?.buildingType === 'string'
          ? checkInStatusQuery.data.buildingType
          : 'other',
      businessType:
        typeof checkInStatusQuery.data?.businessType === 'string'
          ? checkInStatusQuery.data.businessType
          : null,
    }),
    [
      activeCheckInMethod,
      checkInStatusQuery.data?.buildingType,
      checkInStatusQuery.data?.businessType,
    ],
  );

  function openLead(lead: LeadListItem) {
    setSelectedLead(lead);
    setLeadDialogOpen(true);
  }

  const handleEndCallFromList = useCallback((lead: LeadListItem) => {
    setListEndCallLead(lead);
    setListEndCallOpen(true);
  }, []);

  const handleListEndCallOpenChange = useCallback((open: boolean) => {
    setListEndCallOpen(open);
    if (!open) setListEndCallLead(null);
  }, []);

  const handleSelectedUserIdChange = bindUidChange((userId: string) => {
    if (userId !== '' && userId !== 'all') {
      setUnassignedOnly(false);
    }
    setSelectedUserId(userId);
  });

  function handleUnassignedOnlyChange(value: boolean) {
    if (value) {
      setSelectedUserId('');
    }
    setUnassignedOnly(value);
  }

  function handlePageSizeChange(size: LeadsPageSize) {
    setPageSize(size);
    try {
      localStorage.setItem(LEADS_PAGE_SIZE_STORAGE_KEY, String(size));
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <main className={cn(appPageMainClass, 'flex min-h-0 flex-1 flex-col overflow-hidden')}>
        <div className="mb-6 shrink-0" data-tour="leads-page-header">
          <h1 className="text-xl font-semibold text-foreground sm:text-2xl">{t('leads.title')}</h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            {t('leads.description')}
          </p>
        </div>

        {listError != null ? (
          <QueryErrorBanner
            className="mb-4 shrink-0"
            message={getQueryErrorMessage(
              listError,
              t('leads.couldNotLoad')
            )}
            onRetry={refetchLeads}
          />
        ) : null}
        <LeadsFiltersBar
          listScope={listScope}
          users={users}
          branches={branches as BranchListItem[]}
          startDate={startDate}
          endDate={endDate}
          useAllTime={useAllTime}
          selectedStatus={selectedStatus}
          selectedSource={selectedSource}
          selectedEntryType={selectedEntryType}
          selectedTemperature={selectedTemperature}
          selectedPriority={selectedPriority}
          selectedUserId={selectedUserId}
          dateRangePopoverOpen={dateRangePopoverOpen}
          onDateRangePopoverOpenChange={setDateRangePopoverOpen}
          onRangeChange={onLeadsRangeChange}
          onSetUseAllTime={setUseAllTime}
          onResetDateRange={resetDateRangeToDefault}
          onSelectedStatusChange={setSelectedStatus}
          onSelectedSourceChange={setSelectedSource}
          onSelectedEntryTypeChange={setSelectedEntryType}
          onSelectedTemperatureChange={setSelectedTemperature}
          onSelectedPriorityChange={setSelectedPriority}
          onSelectedUserIdChange={handleSelectedUserIdChange}
          unassignedOnly={unassignedOnly}
          allowUnassigned={canViewAll}
          onUnassignedOnlyChange={handleUnassignedOnlyChange}
          userSearchQuery={userSearchQuery}
          onUserSearchQueryChange={setUserSearchQuery}
          isUserSearchLoading={isUserSearchLoading}
          searchInput={searchInput}
          onSearchChange={setSearchInput}
          canDedupe={canDedupe}
          dedupePending={dedupeMutation.isPending}
          onImportClick={() => setImportModalOpen(true)}
          onImportApifyClick={() => setApifyImportModalOpen(true)}
          onDedupeClick={() => setDedupeDialogOpen(true)}
          actions={
            <>
              {canViewAll ? (
                <Button
                  compactMobile
                  type="button"
                  variant="outline"
                  onClick={() => setEngageLeadsOpen(true)}
                  aria-label={t('leads.engageLeads')}
                >
                  <Megaphone className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
                  <CompactMobileLabel>{t('leads.engageLeads')}</CompactMobileLabel>
                </Button>
              ) : null}
              <Button
                compactMobile
                className={cn(
                  'border-0 !rounded',
                  'bg-violet-600 text-white hover:bg-violet-700',
                  'dark:bg-violet-600 dark:text-white dark:hover:bg-violet-500',
                  '[&_svg]:text-white focus-visible:ring-violet-500/40'
                )}
                data-tour="leads-create-button"
                onClick={() => setCreateModalOpen(true)}
                aria-label={t('leads.createLead')}
              >
                <Plus className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
                <CompactMobileLabel>{t('leads.createLead')}</CompactMobileLabel>
              </Button>
            </>
          }
        />
        {hasActiveCall && activeCallLeadUid != null ? (
          <div className="mb-4 flex shrink-0 flex-col gap-3 rounded-lg border-4 border-green-500 bg-green-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-sm font-medium text-green-900">
              <Phone className="size-4 shrink-0" aria-hidden />
              <span>
                {activeCallLeadName ? t('leads.callInProgressWith', { name: activeCallLeadName }) : t('leads.callInProgress')}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {activeCallLead ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="border-green-600 text-green-800 hover:bg-green-100"
                  onClick={() => openLead(activeCallLead)}
                >
                  {t('leads.viewLead')}
                </Button>
              ) : null}
              <Button
                type="button"
                size="sm"
                className="gap-1.5 bg-red-600 text-white hover:bg-red-700"
                onClick={() => {
                  if (activeCallLead) {
                    handleEndCallFromList(activeCallLead);
                  } else {
                    setListEndCallLead(null);
                    setListEndCallOpen(true);
                  }
                }}
              >
                <Phone className="size-4" />
                {t('leads.endCall')}
              </Button>
            </div>
          </div>
        ) : null}
        {canDedupe ? (
          <Dialog open={dedupeDialogOpen} onOpenChange={setDedupeDialogOpen}>
            <DialogContent className="md:max-w-md">
              <DialogHeader>
                <DialogTitle>{t('leads.dedupeTitle')}</DialogTitle>
                <DialogDescription>
                  {t('leads.dedupeDescription')}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className="gap-3">
                <Button
                  type="button"
                  variant="cancel"
                  onClick={() => setDedupeDialogOpen(false)}
                  disabled={dedupeMutation.isPending}
                >
                  {t('actions.cancel')}
                </Button>
                <Button
                  type="button"
                  className="bg-purple-600 text-white hover:bg-purple-700 hover:text-white focus-visible:ring-purple-600/50"
                  onClick={() =>
                    dedupeMutation.mutate(undefined, {
                      onSuccess: (data) => {
                        toast.success(data.message);
                        setDedupeDialogOpen(false);
                      },
                      onError: (err: unknown) => {
                        const msg =
                          err &&
                          typeof err === 'object' &&
                          'response' in err &&
                          err.response &&
                          typeof err.response === 'object' &&
                          'data' in err.response &&
                          err.response.data &&
                          typeof err.response.data === 'object' &&
                          'message' in err.response.data &&
                          typeof (err.response.data as { message: unknown }).message === 'string'
                            ? (err.response.data as { message: string }).message
                            : err instanceof Error
                              ? err.message
                              : t('leads.dedupeFailed');
                        toast.error(msg);
                      },
                    })
                  }
                  disabled={dedupeMutation.isPending}
                >
                  {dedupeMutation.isPending ? t('leads.running') : t('leads.runDedupe')}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        ) : null}
        <div
          data-tour="leads-table"
          className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-border bg-card"
        >
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="hidden lg:block">
              <LeadsInboxView
                leads={leads}
                isLoading={listLoading}
                emptyMessage={t('leads.empty')}
                selectedLeadUid={selectedLead?.uid ?? null}
                activeCallLeadUid={hasActiveCall ? activeCallLeadUid : null}
                activityActorLookup={activityActorLookup}
                onLeadClick={openLead}
                onEndActiveCall={handleEndCallFromList}
              />
            </div>
            <div className="lg:hidden">
              <LeadsTable
                leads={leads}
                isLoading={listLoading}
                emptyMessage={t('leads.empty')}
                activeCallLeadUid={hasActiveCall ? activeCallLeadUid : null}
                activityActorLookup={activityActorLookup}
                onLeadClick={openLead}
                onEndActiveCall={handleEndCallFromList}
              />
            </div>
          </div>
          <LeadsListPagination
            page={page}
            totalPages={totalPages}
            total={total}
            pageSize={pageSize}
            isFetching={activeQuery.isFetching && !activeQuery.isLoading}
            onPageChange={setPage}
            onPageSizeChange={handlePageSizeChange}
          />
        </div>
        <LeadDetailDialog
          open={leadDialogOpen}
          onOpenChange={(open) => {
            setLeadDialogOpen(open);
            if (!open) {
              setSelectedLead(null);
              if (deepLinkLeadUid != null) {
                router.replace('/leads');
              }
            }
          }}
          lead={selectedLead}
          onActionSuccess={() => refetchLeads()}
        />
        <EndVisitDialog
          open={listEndCallOpen}
          onOpenChange={handleListEndCallOpenChange}
          activeVisit={endCallActiveVisit}
          initialFormValues={listEndCallInitialForm}
          title={t('leads.endCallTitle')}
          description={t('leads.endCallDescription')}
          submitLabel={t('leads.endCall')}
          successMessage={t('leads.callEnded')}
          onSuccess={() => {
            checkInStatusQuery.refetch();
            refetchLeads();
          }}
        />
        <ImportLeadsModal
          open={importModalOpen}
          onOpenChange={setImportModalOpen}
          onSuccess={() => refetchLeads()}
        />
        <ImportFromApifyModal
          open={apifyImportModalOpen}
          onOpenChange={setApifyImportModalOpen}
          onSuccess={() => refetchLeads()}
        />
        <CreateLeadModal
          open={createModalOpen}
          onOpenChange={setCreateModalOpen}
        />
        {canViewAll ? (
          <EngageLeadsDialog
            open={engageLeadsOpen}
            onOpenChange={setEngageLeadsOpen}
            matchCount={total}
            filters={engageFilters}
          />
        ) : null}
      </main>
    </div>
  );
}
