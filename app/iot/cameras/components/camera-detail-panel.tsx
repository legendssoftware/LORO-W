'use client';

import * as React from 'react';
import { Radio } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  useRequestViewHdMutation,
  useUpdateViewCameraDisplayNameMutation,
} from '@/api/hooks/use-view-cameras';
import type { ViewCameraRow, ViewPlaybackUrls } from '@/api/types/view';
import { HlsPlayer } from './hls-player';

export function CameraDetailPanel({
  cam,
  useHd,
  onUseHdChange,
}: {
  cam: ViewCameraRow;
  useHd: boolean;
  onUseHdChange: (useHd: boolean) => void;
}) {
  const { t } = useTranslation('screens');
  const [name, setName] = React.useState(cam.displayName ?? '');
  const [hdPlayback, setHdPlayback] = React.useState<ViewPlaybackUrls | null>(
    cam.playback ?? null
  );
  const [syncedCameraId, setSyncedCameraId] = React.useState(cam.viewCameraId);
  const rename = useUpdateViewCameraDisplayNameMutation();
  const hd = useRequestViewHdMutation();

  if (cam.viewCameraId !== syncedCameraId) {
    setSyncedCameraId(cam.viewCameraId);
    setName(cam.displayName ?? '');
    setHdPlayback(cam.playback ?? null);
  }

  const playback = useHd && hdPlayback ? hdPlayback : cam.playback;
  const streamUrl = useHd ? playback?.hdHlsUrl : playback?.hlsUrl;

  return (
    <div className="space-y-4 rounded-lg border border-border p-4">
      <div className="space-y-2">
        <Label htmlFor="cam-display-name">
          {t('pages.cameras.detail.displayName')}
        </Label>
        <div className="flex gap-2">
          <Input
            id="cam-display-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('pages.cameras.detail.displayNamePlaceholder')}
          />
          <Button
            disabled={rename.isPending || !name.trim()}
            onClick={() =>
              rename.mutate({
                viewCameraId: cam.viewCameraId,
                displayName: name.trim(),
              })
            }
          >
            {t('pages.cameras.detail.save')}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
        <p>
          {cam.rtspHealthy
            ? t('pages.cameras.detail.rtspHealthy')
            : t('pages.cameras.detail.rtspDown')}
        </p>
        <p>
          {cam.srtConnected
            ? t('pages.cameras.detail.srtConnected')
            : t('pages.cameras.detail.srtOff')}
        </p>
        <p className="col-span-2 font-mono">{t('pages.cameras.detail.ip', { value: cam.lastIp || '—' })}</p>
        <p className="col-span-2 font-mono">{t('pages.cameras.detail.mac', { value: cam.mac || '—' })}</p>
      </div>

      {streamUrl ? (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={useHd ? 'outline' : 'default'}
              onClick={() => onUseHdChange(false)}
            >
              <Radio className="size-3.5" />
              {t('pages.cameras.detail.liveFeed')}
            </Button>
            <Button
              size="sm"
              variant={useHd ? 'default' : 'outline'}
              disabled={hd.isPending}
              onClick={() => {
                hd.mutate(cam.viewCameraId, {
                  onSuccess: (data) => {
                    setHdPlayback(data.playback);
                    onUseHdChange(true);
                  },
                });
              }}
            >
              {t('pages.cameras.detail.requestHd')}
            </Button>
          </div>
          <HlsPlayer
            className="aspect-video w-full rounded-md bg-black object-contain"
            src={streamUrl}
            username={playback?.playbackUser}
            password={playback?.playbackPassword}
          />
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          {t('pages.cameras.detail.noPlayback')}
        </p>
      )}
    </div>
  );
}
