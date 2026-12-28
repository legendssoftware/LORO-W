'use client';

import * as React from 'react';
import Link from 'next/link';
import { Building2, ListTodo, Monitor, RefreshCw, UserPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { useBranches } from '@/api/hooks/use-branches';
import {
  useSyncViewCamerasMutation,
  useViewBranchesQuery,
  useViewCamerasQuery,
} from '@/api/hooks/use-view-cameras';
import { appPageMainClass } from '@/lib/page-shell';
import { buildViewBranchDisplayMap } from '@/lib/view-branch-display';
import {
  CompactMobileLabel,
  COMPACT_MOBILE_ICON_CLASS,
} from '@/lib/compact-mobile-action';
import { cn } from '@/lib/utils';
import { ListViewToggle, useResponsiveViewMode } from '@/components/standard-list';
import { CameraCard, CameraCardSkeleton, CameraListRow } from './components/camera-card';
import {
  CamerasFiltersBar,
  type CameraOnlineFilter,
} from './components/cameras-filters-bar';
import { BranchAdminPanel } from './components/branch-admin-panel';
import { EnrollPeopleModal } from './components/enroll-people-modal';
import { EnrollmentJobsModal } from './components/enrollment-jobs-modal';

export function CamerasContent() {
  const { t } = useTranslation('screens');
  const camerasQuery = useViewCamerasQuery({ sync: false });
  const syncMutation = useSyncViewCamerasMutation();
  const loroBranchesQuery = useBranches();
  const viewBranchesQuery = useViewBranchesQuery(true);
  const cameras = React.useMemo(
    () => camerasQuery.data ?? [],
    [camerasQuery.data]
  );
  const loroBranches = React.useMemo(
    () => loroBranchesQuery.data ?? [],
    [loroBranchesQuery.data]
  );
  const viewBranches = React.useMemo(
    () => viewBranchesQuery.data ?? [],
    [viewBranchesQuery.data]
  );

  const [search, setSearch] = React.useState('');
  const [layoutMode, setViewMode] = useResponsiveViewMode('cameras', 'grid');
  const [onlineFilter, setOnlineFilter] =
    React.useState<CameraOnlineFilter>('all');
  const [branchFilter, setBranchFilter] = React.useState('all');
  const [enrollOpen, setEnrollOpen] = React.useState(false);
  const [branchAdminOpen, setBranchAdminOpen] = React.useState(false);
  const [jobsOpen, setJobsOpen] = React.useState(false);
  const [jobsBranchId, setJobsBranchId] = React.useState<string | null>(null);

  const branchDisplayByViewId = React.useMemo(() => {
    const ids = cameras
      .map((c) => c.viewBranchId)
      .filter((id): id is string => Boolean(id));
    for (const vb of viewBranches) ids.push(vb.id);
    return buildViewBranchDisplayMap(ids, loroBranches, viewBranches);
  }, [cameras, loroBranches, viewBranches]);

  const branchOptions = React.useMemo(() => {
    const seen = new Set<string>();
    const options: { value: string; label: string; flag?: string }[] = [];
    for (const cam of cameras) {
      if (!cam.viewBranchId || seen.has(cam.viewBranchId)) continue;
      seen.add(cam.viewBranchId);
      const display = branchDisplayByViewId.get(cam.viewBranchId);
      options.push({
        value: cam.viewBranchId,
        label: display?.label ?? cam.viewBranchId,
        flag: display?.flag,
      });
    }
    options.sort((a, b) => a.label.localeCompare(b.label));
    return options;
  }, [cameras, branchDisplayByViewId]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return cameras.filter((cam) => {
      if (onlineFilter === 'online' && !cam.online) return false;
      if (onlineFilter === 'offline' && cam.online) return false;
      if (branchFilter !== 'all' && cam.viewBranchId !== branchFilter) {
        return false;
      }
      if (!q) return true;
      const branchLabel =
        (cam.viewBranchId &&
          branchDisplayByViewId.get(cam.viewBranchId)?.label) ||
        '';
      const hay = [
        cam.displayName,
        cam.viewName,
        cam.mac,
        cam.lastIp,
        cam.viewCameraId,
        cam.viewBranchId,
        branchLabel,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [cameras, search, onlineFilter, branchFilter, branchDisplayByViewId]);

  const onlineCount = cameras.filter((c) => c.online).length;

  function openJobsModal(viewBranchId?: string | null) {
    setJobsBranchId(viewBranchId ?? null);
    setJobsOpen(true);
  }

  return (
    <div className={cn(appPageMainClass, 'flex min-h-0 flex-col gap-4')}>
      <div className="shrink-0 space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
          {t('pages.cameras.page.title')}
        </h1>
        <p className="text-sm text-muted-foreground">
          {t('pages.cameras.page.description')}
        </p>
        {cameras.length > 0 ? (
          <p className="text-xs text-muted-foreground">
            {t('pages.cameras.page.summary', {
              total: cameras.length,
              online: onlineCount,
              offline: cameras.length - onlineCount,
            })}
          </p>
        ) : null}
      </div>

      <div className="sticky top-0 z-10 shrink-0 space-y-3 bg-background/95 py-1 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <CamerasFiltersBar
          search={search}
          onSearchChange={setSearch}
          onlineFilter={onlineFilter}
          onOnlineFilterChange={setOnlineFilter}
          branchFilter={branchFilter}
          onBranchFilterChange={setBranchFilter}
          branchOptions={branchOptions}
          viewToggle={<ListViewToggle value={layoutMode} onChange={setViewMode} />}
          actions={
            <>
              <Button
                variant="outline"
                asChild
                compactMobile
                aria-label={t('pages.cameras.actions.devices')}
              >
                <Link href="/iot">
                  <Monitor className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
                  <CompactMobileLabel>{t('pages.cameras.actions.devices')}</CompactMobileLabel>
                </Link>
              </Button>
              <Button
                variant="outline"
                compactMobile
                disabled={syncMutation.isPending}
                onClick={() => syncMutation.mutate()}
                aria-label={t('pages.cameras.actions.syncFromView')}
              >
                <RefreshCw
                  className={cn(COMPACT_MOBILE_ICON_CLASS, syncMutation.isPending && 'animate-spin')}
                  aria-hidden
                />
                <CompactMobileLabel>{t('pages.cameras.actions.syncFromView')}</CompactMobileLabel>
              </Button>
              <Button
                variant="outline"
                compactMobile
                onClick={() => setBranchAdminOpen(true)}
                aria-label={t('pages.cameras.actions.branchMap')}
              >
                <Building2 className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
                <CompactMobileLabel>{t('pages.cameras.actions.branchMap')}</CompactMobileLabel>
              </Button>
              <Button
                variant="outline"
                compactMobile
                onClick={() => openJobsModal()}
                aria-label={t('pages.cameras.actions.enrollmentJobs')}
              >
                <ListTodo className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
                <CompactMobileLabel>{t('pages.cameras.actions.enrollmentJobs')}</CompactMobileLabel>
              </Button>
              <Button
                compactMobile
                className={cn(
                  'border-0 bg-violet-600 text-white hover:bg-violet-700',
                  'dark:bg-violet-600 dark:text-white dark:hover:bg-violet-500',
                  '[&_svg]:text-white'
                )}
                onClick={() => setEnrollOpen(true)}
                aria-label={t('pages.cameras.actions.enrollPeople')}
              >
                <UserPlus className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
                <CompactMobileLabel>{t('pages.cameras.actions.enrollPeople')}</CompactMobileLabel>
              </Button>
            </>
          }
        />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {camerasQuery.isLoading ? (
          <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <CameraCardSkeleton key={i} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            {cameras.length === 0
              ? t('pages.cameras.list.emptyNone')
              : t('pages.cameras.list.emptyFiltered')}
          </p>
        ) : layoutMode === 'list' ? (
          <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-background">
            {filtered.map((cam) => (
              <CameraListRow
                key={cam.viewCameraId}
                cam={cam}
                branchDisplay={
                  cam.viewBranchId ? branchDisplayByViewId.get(cam.viewBranchId) : null
                }
              />
            ))}
          </div>
        ) : (
          <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {filtered.map((cam) => (
              <CameraCard
                key={cam.viewCameraId}
                cam={cam}
                branchDisplay={
                  cam.viewBranchId
                    ? branchDisplayByViewId.get(cam.viewBranchId)
                    : null
                }
              />
            ))}
          </div>
        )}
      </div>

      <EnrollPeopleModal open={enrollOpen} onOpenChange={setEnrollOpen} />
      <BranchAdminPanel
        open={branchAdminOpen}
        onOpenChange={setBranchAdminOpen}
      />
      <EnrollmentJobsModal
        open={jobsOpen}
        onOpenChange={setJobsOpen}
        initialViewBranchId={jobsBranchId}
        onEnrollPeople={() => {
          setJobsOpen(false);
          setEnrollOpen(true);
        }}
      />
    </div>
  );
}
