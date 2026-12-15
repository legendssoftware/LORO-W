'use client';

import * as React from 'react';
import Link from 'next/link';
import { Building2, RefreshCw, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  useSyncViewCamerasMutation,
  useViewCamerasQuery,
} from '@/api/hooks/use-view-cameras';
import { appPageMainClass } from '@/lib/page-shell';
import { cn } from '@/lib/utils';
import { CameraCard, CameraCardSkeleton } from './components/camera-card';
import {
  CamerasFiltersBar,
  type CameraOnlineFilter,
} from './components/cameras-filters-bar';
import { BranchAdminPanel } from './components/branch-admin-panel';
import { EnrollPeopleModal } from './components/enroll-people-modal';

export function CamerasContent() {
  const camerasQuery = useViewCamerasQuery({ sync: false });
  const syncMutation = useSyncViewCamerasMutation();
  const cameras = React.useMemo(
    () => camerasQuery.data ?? [],
    [camerasQuery.data]
  );

  const [search, setSearch] = React.useState('');
  const [onlineFilter, setOnlineFilter] =
    React.useState<CameraOnlineFilter>('all');
  const [branchFilter, setBranchFilter] = React.useState('all');
  const [enrollOpen, setEnrollOpen] = React.useState(false);
  const [branchAdminOpen, setBranchAdminOpen] = React.useState(false);

  const branchOptions = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const cam of cameras) {
      if (!cam.viewBranchId) continue;
      if (!map.has(cam.viewBranchId)) {
        map.set(cam.viewBranchId, cam.viewBranchId);
      }
    }
    return Array.from(map.entries()).map(([value, label]) => ({
      value,
      label,
    }));
  }, [cameras]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return cameras.filter((cam) => {
      if (onlineFilter === 'online' && !cam.online) return false;
      if (onlineFilter === 'offline' && cam.online) return false;
      if (branchFilter !== 'all' && cam.viewBranchId !== branchFilter) {
        return false;
      }
      if (!q) return true;
      const hay = [
        cam.displayName,
        cam.viewName,
        cam.mac,
        cam.lastIp,
        cam.viewCameraId,
        cam.viewBranchId,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [cameras, search, onlineFilter, branchFilter]);

  const onlineCount = cameras.filter((c) => c.online).length;

  return (
    <div className={cn(appPageMainClass, 'flex min-h-0 flex-col gap-4')}>
      <div className="shrink-0 space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
          Cameras
        </h1>
        <p className="text-sm text-muted-foreground">
          VieW hardware admin — live streams, branch mapping, and people
          enrollment.
        </p>
        {cameras.length > 0 ? (
          <p className="text-xs text-muted-foreground">
            {cameras.length} cameras · {onlineCount} online ·{' '}
            {cameras.length - onlineCount} offline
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
          actions={
            <>
              <Button variant="outline" asChild>
                <Link href="/iot">Devices</Link>
              </Button>
              <Button
                variant="outline"
                disabled={syncMutation.isPending}
                onClick={() => syncMutation.mutate()}
              >
                <RefreshCw className="size-4" />
                Sync from VieW
              </Button>
              <Button
                variant="outline"
                onClick={() => setBranchAdminOpen(true)}
              >
                <Building2 className="size-4" />
                Branch map
              </Button>
              <Button
                className={cn(
                  'bg-violet-600 text-white hover:bg-violet-700',
                  'dark:bg-violet-600 dark:text-white dark:hover:bg-violet-500'
                )}
                onClick={() => setEnrollOpen(true)}
              >
                <UserPlus className="size-4" />
                Enroll People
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
              ? 'No cameras mirrored yet. Sync from VieW after branches are mapped.'
              : 'No cameras match your filters.'}
          </p>
        ) : (
          <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {filtered.map((cam) => (
              <CameraCard key={cam.viewCameraId} cam={cam} />
            ))}
          </div>
        )}
      </div>

      <EnrollPeopleModal open={enrollOpen} onOpenChange={setEnrollOpen} />
      <BranchAdminPanel
        open={branchAdminOpen}
        onOpenChange={setBranchAdminOpen}
      />
    </div>
  );
}
