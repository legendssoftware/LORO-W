'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  useTokenReady,
  useSessionSync,
  useBranches,
  useIotDevices,
} from '@/api/hooks';
import type { IotDevice } from '@/api/types/iot';
import type { DeviceStatus, DeviceType } from '@/api/types/iot';
import { LoadingSpinner } from '@/components/loading-spinner';
import { Button } from '@/components/ui/button';
import { isStaffDashboardVisible } from '@/lib/access';
import { appPageMainClass } from '@/lib/page-shell';
import { cn } from '@/lib/utils';
import { ListViewToggle, useResponsiveViewMode } from '@/components/standard-list';
import {
  IotDeviceCard,
  IotDeviceCardSkeleton,
  IotDeviceListRow,
} from '@/app/iot/components/iot-device-card';
import {
  IOT_FILTER_ALL,
  IotFiltersBar,
} from '@/app/iot/components/iot-filters-bar';
import { IotDeviceDialog } from '@/app/iot/components/iot-device-dialog';
import { useTranslation } from 'react-i18next';

export function IotContent() {
  const { t } = useTranslation('screens');
  const { isTokenReady } = useTokenReady();
  const { backendUserData: profile } = useSessionSync();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const [search, setSearch] = useState('');
  const [layoutMode, setViewMode] = useResponsiveViewMode('iot', 'grid');
  const [statusFilter, setStatusFilter] = useState<
    typeof IOT_FILTER_ALL | DeviceStatus
  >(IOT_FILTER_ALL);
  const [typeFilter, setTypeFilter] = useState<
    typeof IOT_FILTER_ALL | DeviceType
  >(IOT_FILTER_ALL);
  const [branchUidFilter, setBranchUidFilter] = useState<
    typeof IOT_FILTER_ALL | string
  >(IOT_FILTER_ALL);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogDevice, setDialogDevice] = useState<IotDevice | null>(null);

  const branchesQuery = useBranches({
    enabled: mounted && isTokenReady,
  });
  const branches = branchesQuery.data ?? [];

  const listParams = useMemo(
    () => ({
      page: 1,
      limit: 100,
      ...(statusFilter !== IOT_FILTER_ALL && { status: statusFilter }),
      ...(typeFilter !== IOT_FILTER_ALL && { deviceType: typeFilter }),
    }),
    [statusFilter, typeFilter]
  );

  const devicesQuery = useIotDevices(listParams, {
    enabled: mounted && isTokenReady,
    refetchInterval: 30_000,
  });

  const filteredDevices = useMemo(() => {
    const rows = devicesQuery.data?.data ?? [];
    let out = rows;
    if (branchUidFilter !== IOT_FILTER_ALL) {
      const uid = branchUidFilter;
      out = out.filter((d) => String(d.branchUid ?? d.branchID) === uid);
    }
    const q = search.trim().toLowerCase();
    if (!q) return out;
    return out.filter(
      (d) =>
        d.deviceID.toLowerCase().includes(q) ||
        d.deviceTag.toLowerCase().includes(q) ||
        d.devicLocation.toLowerCase().includes(q) ||
        (d.displayName?.toLowerCase().includes(q) ?? false)
    );
  }, [devicesQuery.data, search, branchUidFilter]);

  const isStaff = isStaffDashboardVisible(profile?.accessLevel);
  const isLoading = devicesQuery.isLoading;

  if (!mounted || !isTokenReady) {
    return <LoadingSpinner wrapperClassName="py-12" />;
  }

  if (profile && !isStaff) {
    return (
      <div className={appPageMainClass}>
        <p className="text-center text-muted-foreground py-12">
          {t('pages.iot.staffOnly')}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      <main className={cn(appPageMainClass, 'flex min-h-0 flex-1 flex-col')}>
        <div className="shrink-0 mb-6 flex flex-wrap items-start justify-between gap-3" data-tour="iot-page-header">
          <div>
            <h1 className="text-xl font-semibold text-foreground sm:text-2xl">
              {t('pages.iot.title')}
            </h1>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
              {t('pages.iot.description')}
            </p>
          </div>
          <Button variant="outline" asChild>
            <Link href="/iot/cameras">Cameras</Link>
          </Button>
        </div>

        <div data-tour="iot-toolbar">
          <IotFiltersBar
          search={search}
          onSearchChange={setSearch}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          typeFilter={typeFilter}
          onTypeFilterChange={setTypeFilter}
          branchUidFilter={branchUidFilter}
          onBranchUidFilterChange={setBranchUidFilter}
          branches={branches}
          viewToggle={<ListViewToggle value={layoutMode} onChange={setViewMode} />}
          onAddDevice={() => {
            setDialogDevice(null);
            setDialogOpen(true);
          }}
        />
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto" {...(isLoading ? {} : { 'data-tour': 'iot-grid' })}>
          {isLoading ? (
            <div className="grid min-w-0 gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 12 }).map((_, i) => (
                <IotDeviceCardSkeleton key={i} />
              ))}
            </div>
          ) : layoutMode === 'list' ? (
            filteredDevices.length > 0 ? (
              <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-background">
                {filteredDevices.map((device) => (
                  <IotDeviceListRow
                    key={device.id}
                    device={device}
                    onClick={() => {
                      setDialogDevice(device);
                      setDialogOpen(true);
                    }}
                  />
                ))}
              </div>
            ) : null
          ) : (
            <div className="grid min-w-0 gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
              {filteredDevices.map((device) => (
                <IotDeviceCard
                  key={device.id}
                  device={device}
                  onClick={() => {
                    setDialogDevice(device);
                    setDialogOpen(true);
                  }}
                />
              ))}
            </div>
          )}
          {!isLoading && filteredDevices.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              No devices to show. Add one or adjust filters.
            </p>
          ) : null}
        </div>
      </main>

      <IotDeviceDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setDialogDevice(null);
        }}
        device={dialogDevice}
        branches={branches}
      />
    </div>
  );
}
