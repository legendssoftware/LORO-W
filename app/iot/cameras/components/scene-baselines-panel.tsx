'use client';

import * as React from 'react';
import { ImagePlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  SearchableOptionListPicker,
  type SearchableOptionRow,
} from '@/components/filters/searchable-filter-comboboxes';
import {
  useCameraBaselinesQuery,
  useUploadBaselineMutation,
} from '@/api/hooks/use-view-cameras';
import type { SceneBaselineKind } from '@/api/types/view';

function fileToBase64(file: File, readErrorMessage: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? '');
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(reader.error ?? new Error(readErrorMessage));
    reader.readAsDataURL(file);
  });
}

export function SceneBaselinesPanel({
  viewCameraId,
}: {
  viewCameraId: string;
}) {
  const { t } = useTranslation('screens');
  const kindOptions = React.useMemo<SearchableOptionRow[]>(
    () => [
      { value: 'door_closed', label: t('pages.cameras.baselines.kind.door_closed') },
      { value: 'door_open', label: t('pages.cameras.baselines.kind.door_open') },
    ],
    [t]
  );
  const baselinesQuery = useCameraBaselinesQuery(viewCameraId);
  const upload = useUploadBaselineMutation();
  const [kind, setKind] = React.useState<SceneBaselineKind>('door_closed');
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const baselines = baselinesQuery.data ?? [];

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const imageBase64 = await fileToBase64(
      file,
      t('pages.cameras.baselines.readError')
    );
    upload.mutate({ cameraId: viewCameraId, kind, imageBase64 });
  }

  return (
    <div className="space-y-4 rounded-lg border border-border p-4">
      <div>
        <h2 className="font-medium text-sm">
          {t('pages.cameras.baselines.title')}
        </h2>
        <p className="text-xs text-muted-foreground">
          {t('pages.cameras.baselines.description')}
        </p>
      </div>

      <div className="space-y-2">
        <Label>{t('pages.cameras.baselines.kindLabel')}</Label>
        <SearchableOptionListPicker
          selectedValue={kind}
          onValueChange={(value) => setKind(value as SceneBaselineKind)}
          options={kindOptions}
          includeAllOption={false}
          searchPlaceholder={t('pages.cameras.baselines.searchKinds')}
          emptyMessage={t('pages.cameras.baselines.noKinds')}
          triggerIcon={<ImagePlus className="size-4 shrink-0" />}
          triggerClassName="w-full sm:w-full"
        />
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png"
          className="hidden"
          onChange={(e) => void handleFileChange(e)}
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={upload.isPending}
          onClick={() => fileInputRef.current?.click()}
        >
          <ImagePlus className="size-4" />
          {t('pages.cameras.baselines.upload')}
        </Button>
      </div>

      {baselinesQuery.isLoading ? (
        <p className="text-xs text-muted-foreground">
          {t('pages.cameras.baselines.loading')}
        </p>
      ) : baselines.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          {t('pages.cameras.baselines.empty')}
        </p>
      ) : (
        <ul className="space-y-3">
          {baselines.map((baseline) => (
            <li key={baseline.id} className="space-y-1 text-xs">
              <p className="font-medium capitalize">
                {t(`pages.cameras.baselines.kind.${baseline.kind}`, {
                  defaultValue: baseline.kind.replace('_', ' '),
                })}
              </p>
              {baseline.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={baseline.imageUrl}
                  alt={t('pages.cameras.baselines.alt', {
                    kind: t(`pages.cameras.baselines.kind.${baseline.kind}`, {
                      defaultValue: baseline.kind,
                    }),
                  })}
                  className="h-28 w-full rounded-md border border-border object-cover"
                />
              ) : (
                <p className="text-muted-foreground">
                  {t('pages.cameras.baselines.storedAt', {
                    path: baseline.filePath,
                  })}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
