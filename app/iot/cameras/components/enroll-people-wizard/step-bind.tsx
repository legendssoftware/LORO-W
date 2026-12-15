'use client';

import * as React from 'react';
import type { Control, UseFormSetValue, UseFormWatch } from 'react-hook-form';
import { Building2, Camera } from 'lucide-react';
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
  branchOptions: { value: string; label: string }[];
}) {
  const selectedBranchId = watch('viewBranchId');

  const branchPickerOptions = React.useMemo(
    () =>
      branchOptions.map((b) => ({
        value: b.value,
        label: b.label,
        icon: formOptionIcon(Building2),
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
        Bind enrollment to a VieW branch and associated camera. The edge agent
        for that branch will apply the face to local CompreFace.
      </p>
      <FormField
        control={control}
        name="viewBranchId"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Select branch</FormLabel>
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
                placeholder="Select branch"
                searchPlaceholder="Search branches…"
                emptyMessage="No branches found"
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
            <FormLabel>Associated camera</FormLabel>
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
                placeholder="Select camera"
                searchPlaceholder="Search cameras…"
                emptyMessage="No cameras for this branch"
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
