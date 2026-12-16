'use client';

import * as React from 'react';
import type { Control, UseFormSetValue, UseFormWatch } from 'react-hook-form';
import { Camera } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { FormOptionPicker, formOptionIcon } from '@/components/step-form';
import type { ViewCameraRow } from '@/api/types/view';
import type { EnrollPeopleWizardValues } from '@/lib/view-enrollment/schemas';

export function StepBind({
  control,
  setValue,
  watch,
  cameras,
  branchOptions,
}: {
  control: Control<EnrollPeopleWizardValues>;
  setValue: UseFormSetValue<EnrollPeopleWizardValues>;
  watch: UseFormWatch<EnrollPeopleWizardValues>;
  cameras: ViewCameraRow[];
  branchOptions: { value: string; label: string; flag?: string }[];
}) {
  const { t } = useTranslation('screens');
  const selectedBranchId = watch('viewBranchId');

  const branchPickerOptions = React.useMemo(
    () =>
      branchOptions.map((b) => ({
        value: b.value,
        label: b.label,
        icon: (
          <span className="shrink-0 text-base leading-none" aria-hidden>
            {b.flag ?? '🌍'}
          </span>
        ),
      })),
    [branchOptions]
  );

  const cameraPickerOptions = React.useMemo(() => {
    const filtered = selectedBranchId
      ? cameras.filter((c) => c.viewBranchId === selectedBranchId)
      : cameras;
    return filtered.map((c) => ({
      value: c.viewCameraId,
      label:
        c.displayName?.trim() ||
        c.viewName?.trim() ||
        c.mac ||
        c.viewCameraId,
      icon: formOptionIcon(Camera),
    }));
  }, [cameras, selectedBranchId]);

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {t('pages.cameras.enroll.bind.intro')}
      </p>
      <FormField
        control={control}
        name="viewBranchId"
        render={({ field }) => (
          <FormItem>
            <FormLabel>{t('pages.cameras.enroll.bind.branchLabel')}</FormLabel>
            <FormControl>
              <FormOptionPicker
                value={field.value}
                onValueChange={(value) => {
                  field.onChange(value);
                  const camId = watch('viewCameraId');
                  const cam = cameras.find((c) => c.viewCameraId === camId);
                  if (cam && cam.viewBranchId !== value) {
                    setValue('viewCameraId', '', { shouldValidate: true });
                  }
                }}
                options={branchPickerOptions}
                placeholder={t('pages.cameras.enroll.bind.branchPlaceholder')}
                searchPlaceholder={t('pages.cameras.enroll.bind.searchBranches')}
                emptyMessage={t('pages.cameras.enroll.bind.noBranches')}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="viewCameraId"
        render={({ field }) => (
          <FormItem>
            <FormLabel>{t('pages.cameras.enroll.bind.cameraLabel')}</FormLabel>
            <FormControl>
              <FormOptionPicker
                value={field.value}
                onValueChange={(value) => {
                  field.onChange(value);
                  const cam = cameras.find((c) => c.viewCameraId === value);
                  if (cam?.viewBranchId) {
                    setValue('viewBranchId', cam.viewBranchId, {
                      shouldValidate: true,
                    });
                  }
                }}
                options={cameraPickerOptions}
                placeholder={t('pages.cameras.enroll.bind.cameraPlaceholder')}
                searchPlaceholder={t('pages.cameras.enroll.bind.searchCameras')}
                emptyMessage={t('pages.cameras.enroll.bind.noCameras')}
                disabled={!selectedBranchId && cameras.length === 0}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}
