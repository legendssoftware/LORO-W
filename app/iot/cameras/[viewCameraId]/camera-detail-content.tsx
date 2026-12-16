'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, RefreshCw, UserPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useSyncViewCamerasMutation,
  useViewCameraQuery,
} from '@/api/hooks/use-view-cameras';
import { appPageMainClass } from '@/lib/page-shell';
import { cn } from '@/lib/utils';
import { CameraDetailPanel } from '../components/camera-detail-panel';
import { EnrolledPeoplePanel } from '../components/enrolled-people-panel';
import { EnrollPeopleModal } from '../components/enroll-people-modal';
import { SceneBaselinesPanel } from '../components/scene-baselines-panel';

export function CameraDetailContent({ viewCameraId }: { viewCameraId: string }) {
  const { t } = useTranslation('screens');
  const cameraQuery = useViewCameraQuery(viewCameraId);
  const syncMutation = useSyncViewCamerasMutation();
  const [useHd, setUseHd] = React.useState(false);
  const [hdCameraId, setHdCameraId] = React.useState(viewCameraId);
  const [enrollOpen, setEnrollOpen] = React.useState(false);

  if (viewCameraId !== hdCameraId) {
    setHdCameraId(viewCameraId);
    setUseHd(false);
  }

  const cam = cameraQuery.data ?? null;
  const title =
    cam?.displayName?.trim() ||
    cam?.viewName?.trim() ||
    cam?.mac ||
    viewCameraId;

  return (
    <div className={cn(appPageMainClass, 'flex min-h-0 flex-col gap-4')}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <Button variant="ghost" size="sm" className="-ml-2 h-8 px-2" asChild>
            <Link href="/iot/cameras">
              <ArrowLeft className="size-4" />
              {t('pages.cameras.page.title')}
            </Link>
          </Button>
          {cameraQuery.isLoading ? (
            <Skeleton className="h-8 w-48" />
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-2xl font-bold tracking-tight text-foreground">
                {title}
              </h1>
              {cam ? (
                <Badge
                  variant="outline"
                  className={cn(
                    'text-[11px]',
                    cam.online
                      ? 'border-green-500 text-green-700 dark:text-green-400'
                      : 'border-red-500 text-red-700 dark:text-red-400'
                  )}
                >
                  {cam.online
                    ? t('pages.cameras.filters.online')
                    : t('pages.cameras.filters.offline')}
                </Badge>
              ) : null}
            </div>
          )}
          <p className="font-mono text-xs text-muted-foreground">
            {cam?.viewCameraId ?? viewCameraId}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link href="/iot">{t('pages.cameras.actions.devices')}</Link>
          </Button>
          <Button
            variant="outline"
            disabled={syncMutation.isPending}
            onClick={() => syncMutation.mutate()}
          >
            <RefreshCw className="size-4" />
            {t('pages.cameras.actions.syncFromView')}
          </Button>
          <Button
            className={cn(
              'bg-violet-600 text-white hover:bg-violet-700',
              'dark:bg-violet-600 dark:text-white dark:hover:bg-violet-500'
            )}
            onClick={() => setEnrollOpen(true)}
            disabled={!cam}
          >
            <UserPlus className="size-4" />
            {t('pages.cameras.actions.enrollPeople')}
          </Button>
        </div>
      </div>

      {cameraQuery.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="aspect-video w-full rounded-lg" />
          <Skeleton className="h-40 w-full rounded-lg" />
        </div>
      ) : !cam ? (
        <p className="py-12 text-center text-sm text-muted-foreground">
          {t('pages.cameras.detailPage.notFound')}
        </p>
      ) : (
        <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <CameraDetailPanel
            cam={cam}
            useHd={useHd}
            onUseHdChange={setUseHd}
          />
          <div className="flex min-w-0 flex-col gap-4">
            <EnrolledPeoplePanel viewBranchId={cam.viewBranchId} />
            <SceneBaselinesPanel viewCameraId={cam.viewCameraId} />
          </div>
        </div>
      )}

      <EnrollPeopleModal
        open={enrollOpen}
        onOpenChange={setEnrollOpen}
        defaultViewCameraId={cam?.viewCameraId ?? viewCameraId}
        defaultViewBranchId={cam?.viewBranchId ?? null}
      />
    </div>
  );
}
