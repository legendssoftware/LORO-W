'use client';

import Link from 'next/link';
import { Camera, Radio, Wifi, WifiOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ListThumbnail } from '@/components/standard-list';
import type { ViewCameraRow } from '@/api/types/view';
import type { ViewBranchDisplay } from '@/lib/view-branch-display';
import { cn } from '@/lib/utils';

function cameraTitle(cam: ViewCameraRow): string {
  return (
    cam.displayName?.trim() ||
    cam.viewName?.trim() ||
    cam.mac ||
    cam.viewCameraId
  );
}

/** Compact list-view row: camera thumbnail, name, branch, online badge. */
export function CameraListRow({
  cam,
  branchDisplay,
}: {
  cam: ViewCameraRow;
  branchDisplay?: ViewBranchDisplay | null;
}) {
  const { t } = useTranslation('screens');
  const online = Boolean(cam.online);
  const branchLabel = branchDisplay?.label || cam.viewBranchId || '—';
  return (
    <Link
      href={`/iot/cameras/${encodeURIComponent(cam.viewCameraId)}`}
      className="flex min-w-0 items-center gap-3 px-3 py-2.5 transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
    >
      <ListThumbnail
        alt={cameraTitle(cam)}
        icon={Camera}
        avatar
        className="bg-violet-600 text-white"
      />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-foreground">{cameraTitle(cam)}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {branchDisplay?.flag ? `${branchDisplay.flag} ` : ''}
          {branchLabel}
        </span>
      </span>
      <Badge
        variant="outline"
        className={cn(
          'shrink-0 text-[11px]',
          online
            ? 'border-green-500 text-green-700 dark:text-green-400'
            : 'border-red-500 text-red-700 dark:text-red-400'
        )}
      >
        {online ? t('pages.cameras.filters.online') : t('pages.cameras.filters.offline')}
      </Badge>
    </Link>
  );
}

export function CameraCard({
  cam,
  branchDisplay,
}: {
  cam: ViewCameraRow;
  branchDisplay?: ViewBranchDisplay | null;
}) {
  const { t } = useTranslation('screens');
  const href = `/iot/cameras/${encodeURIComponent(cam.viewCameraId)}`;
  const online = Boolean(cam.online);
  const branchLabel = branchDisplay?.label || cam.viewBranchId || '—';
  const branchFlag = branchDisplay?.flag;

  return (
    <Link href={href} className="block min-w-0 focus-visible:outline-none">
      <Card
        className={cn(
          'h-full transition-colors hover:bg-muted/30',
          online ? 'border-green-500' : 'border-red-500'
        )}
      >
        <CardContent className="flex flex-col gap-3 p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-3">
              <span
                className={cn(
                  'inline-flex size-10 shrink-0 items-center justify-center rounded-full',
                  'bg-violet-600 text-white'
                )}
                aria-hidden
              >
                <Camera className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold text-sm text-foreground">
                  {cameraTitle(cam)}
                </p>
                <p className="truncate font-mono text-xs text-muted-foreground">
                  {cam.mac || cam.viewCameraId}
                </p>
              </div>
            </div>
            <Badge
              variant="outline"
              className={cn(
                'shrink-0 text-[11px]',
                online
                  ? 'border-green-500 text-green-700 dark:text-green-400'
                  : 'border-red-500 text-red-700 dark:text-red-400'
              )}
            >
              {online
                ? t('pages.cameras.filters.online')
                : t('pages.cameras.filters.offline')}
            </Badge>
          </div>

          <div className="grid gap-1 text-xs text-muted-foreground">
            <p className="truncate font-mono">{t('pages.cameras.card.ip', { value: cam.lastIp || '—' })}</p>
            <p className="flex min-w-0 items-center gap-1.5 truncate">
              {branchFlag ? (
                <span className="shrink-0 text-base leading-none" aria-hidden>
                  {branchFlag}
                </span>
              ) : null}
              <span className="truncate">
                {t('pages.cameras.card.branch', { label: branchLabel })}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[11px]',
                cam.rtspHealthy
                  ? 'text-green-700 dark:text-green-400'
                  : 'text-muted-foreground'
              )}
            >
              <Radio className="size-3" aria-hidden />
              {cam.rtspHealthy
                ? t('pages.cameras.card.rtspOn')
                : t('pages.cameras.card.rtspDown')}
            </span>
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[11px]',
                cam.srtConnected
                  ? 'text-green-700 dark:text-green-400'
                  : 'text-muted-foreground'
              )}
            >
              {cam.srtConnected ? (
                <Wifi className="size-3" aria-hidden />
              ) : (
                <WifiOff className="size-3" aria-hidden />
              )}
              {cam.srtConnected
                ? t('pages.cameras.card.srtOn')
                : t('pages.cameras.card.srtOff')}
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

export function CameraCardSkeleton() {
  return (
    <Card className="h-full">
      <CardContent className="flex flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
          <Skeleton className="h-5 w-14" />
        </div>
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-3 w-36" />
        <div className="flex gap-2">
          <Skeleton className="h-5 w-20 rounded-full" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
      </CardContent>
    </Card>
  );
}
