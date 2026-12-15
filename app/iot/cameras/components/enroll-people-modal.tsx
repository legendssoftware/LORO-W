'use client';

import { useEffect, useMemo } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { Form } from '@/components/ui/form';
import { StepFormDialog, useStepForm } from '@/components/step-form';
import {
  useCreateEnrollmentJobMutation,
  useViewBranchesQuery,
  useViewCamerasQuery,
} from '@/api/hooks/use-view-cameras';
import {
  ENROLL_PEOPLE_WIZARD_STEPS,
  buildEnrollmentSubject,
  enrollPeopleWizardSchema,
  getDefaultEnrollPeopleWizardValues,
  type EnrollPeopleWizardValues,
} from '@/lib/view-enrollment/schemas';
import { StepSubject } from './enroll-people-wizard/step-subject';
import { StepPhoto } from './enroll-people-wizard/step-photo';
import { StepBind } from './enroll-people-wizard/step-bind';
import { StepReview } from './enroll-people-wizard/step-review';

export interface EnrollPeopleModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Prefill bind step when opened from a camera detail page. */
  defaultViewCameraId?: string | null;
  defaultViewBranchId?: string | null;
}

export function EnrollPeopleModal({
  open,
  onOpenChange,
  defaultViewCameraId,
  defaultViewBranchId,
}: EnrollPeopleModalProps) {
  const camerasQuery = useViewCamerasQuery({ sync: false, enabled: open });
  const branchesQuery = useViewBranchesQuery(open);
  const enroll = useCreateEnrollmentJobMutation();

  const cameras = useMemo(
    () => camerasQuery.data ?? [],
    [camerasQuery.data]
  );
  const viewBranches = useMemo(
    () => branchesQuery.data ?? [],
    [branchesQuery.data]
  );

  const form = useForm<EnrollPeopleWizardValues>({
    resolver: zodResolver(enrollPeopleWizardSchema),
    defaultValues: getDefaultEnrollPeopleWizardValues({
      viewBranchId: defaultViewBranchId ?? '',
      viewCameraId: defaultViewCameraId ?? '',
    }),
    mode: 'onChange',
  });
  const nav = useStepForm({
    form,
    steps: ENROLL_PEOPLE_WIZARD_STEPS,
    mode: 'create',
  });

  useEffect(() => {
    if (!open) {
      form.reset(
        getDefaultEnrollPeopleWizardValues({
          viewBranchId: defaultViewBranchId ?? '',
          viewCameraId: defaultViewCameraId ?? '',
        })
      );
      return;
    }
    form.reset(
      getDefaultEnrollPeopleWizardValues({
        viewBranchId: defaultViewBranchId ?? '',
        viewCameraId: defaultViewCameraId ?? '',
      })
    );
  }, [open, defaultViewBranchId, defaultViewCameraId, form]);

  const branchOptions = useMemo(() => {
    const fromApi = viewBranches.map((b) => ({
      value: b.id,
      label: b.name?.trim() || b.id,
    }));
    const fromCams = new Map<string, string>();
    for (const cam of cameras) {
      if (!cam.viewBranchId) continue;
      if (!fromCams.has(cam.viewBranchId)) {
        fromCams.set(cam.viewBranchId, cam.viewBranchId);
      }
    }
    for (const [id, label] of fromCams) {
      if (!fromApi.some((b) => b.value === id)) {
        fromApi.push({ value: id, label });
      }
    }
    return fromApi;
  }, [viewBranches, cameras]);

  const watched = useWatch({ control: form.control });
  const values: EnrollPeopleWizardValues = {
    ...getDefaultEnrollPeopleWizardValues(),
    ...watched,
  };
  const branchLabel =
    branchOptions.find((b) => b.value === values.viewBranchId)?.label ?? '';
  const cameraLabel = (() => {
    const cam = cameras.find((c) => c.viewCameraId === values.viewCameraId);
    if (!cam) return '';
    return (
      cam.displayName?.trim() ||
      cam.viewName?.trim() ||
      cam.mac ||
      cam.viewCameraId
    );
  })();

  async function handleSubmit(submitted: EnrollPeopleWizardValues) {
    try {
      await enroll.mutateAsync({
        viewBranchId: submitted.viewBranchId,
        action: 'enroll',
        subject: buildEnrollmentSubject(submitted),
        imageBase64: submitted.imageBase64,
      });
      onOpenChange(false);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to queue enrollment';
      toast.error(message);
    }
  }

  const isPending = enroll.isPending || form.formState.isSubmitting;

  return (
    <Form {...form}>
      <StepFormDialog
        open={open}
        onOpenChange={onOpenChange}
        icon={UserPlus}
        title="Enroll Person"
        description="Enroll a subject for local CompreFace edge recognition"
        nav={nav}
        onSubmit={form.handleSubmit(handleSubmit, nav.handleInvalid)}
        isPending={isPending}
        submitLabel="Queue enroll"
        bodyClassName="min-h-[320px]"
      >
        {nav.step === 0 && <StepSubject control={form.control} />}
        {nav.step === 1 && (
          <StepPhoto
            control={form.control}
            setValue={form.setValue}
            imageBase64={values.imageBase64}
            imageFileName={values.imageFileName}
            imageSizeLabel={values.imageSizeLabel}
          />
        )}
        {nav.step === 2 && (
          <StepBind
            control={form.control}
            setValue={form.setValue}
            watch={form.watch}
            cameras={cameras}
            branchOptions={branchOptions}
          />
        )}
        {nav.step === 3 && (
          <StepReview
            values={values}
            branchLabel={branchLabel}
            cameraLabel={cameraLabel}
          />
        )}
      </StepFormDialog>
    </Form>
  );
}
