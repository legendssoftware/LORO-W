'use client';

import { useEffect, useMemo } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { UserPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { Form } from '@/components/ui/form';
import { StepFormDialog, useStepForm } from '@/components/step-form';
import { useBranches } from '@/api/hooks/use-branches';
import {
  useCreateEnrollmentJobMutation,
  useViewBranchesQuery,
  useViewCamerasQuery,
} from '@/api/hooks/use-view-cameras';
import {
  buildEnrollPeopleWizardSteps,
  buildEnrollmentSubject,
  createEnrollPeopleWizardSchema,
  getDefaultEnrollPeopleWizardValues,
  type EnrollPeopleWizardValues,
} from '@/lib/view-enrollment/schemas';
import { resolveViewBranchDisplay } from '@/lib/view-branch-display';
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
  const { t } = useTranslation('screens');
  const camerasQuery = useViewCamerasQuery({ sync: false, enabled: open });
  const branchesQuery = useViewBranchesQuery(open);
  const loroBranchesQuery = useBranches({ enabled: open });
  const enroll = useCreateEnrollmentJobMutation();

  const cameras = useMemo(
    () => camerasQuery.data ?? [],
    [camerasQuery.data]
  );
  const viewBranches = useMemo(
    () => branchesQuery.data ?? [],
    [branchesQuery.data]
  );
  const loroBranches = useMemo(
    () => loroBranchesQuery.data ?? [],
    [loroBranchesQuery.data]
  );

  const schema = useMemo(
    () =>
      createEnrollPeopleWizardSchema({
        subjectRequired: t('pages.cameras.enroll.errors.subjectRequired'),
        photoRequired: t('pages.cameras.enroll.errors.photoRequired'),
        branchRequired: t('pages.cameras.enroll.errors.branchRequired'),
        cameraRequired: t('pages.cameras.enroll.errors.cameraRequired'),
      }),
    [t]
  );
  const steps = useMemo(
    () =>
      buildEnrollPeopleWizardSteps({
        subject: t('pages.cameras.enroll.steps.subject'),
        photo: t('pages.cameras.enroll.steps.photo'),
        bind: t('pages.cameras.enroll.steps.bind'),
        review: t('pages.cameras.enroll.steps.review'),
      }),
    [t]
  );

  const form = useForm<EnrollPeopleWizardValues>({
    resolver: zodResolver(schema),
    defaultValues: getDefaultEnrollPeopleWizardValues({
      viewBranchId: defaultViewBranchId ?? '',
      viewCameraId: defaultViewCameraId ?? '',
    }),
    mode: 'onChange',
  });
  const nav = useStepForm({
    form,
    steps,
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
    const ids = new Set<string>();
    for (const b of viewBranches) ids.add(b.id);
    for (const cam of cameras) {
      if (cam.viewBranchId) ids.add(cam.viewBranchId);
    }
    return Array.from(ids).map((id) => {
      const display = resolveViewBranchDisplay(id, loroBranches, viewBranches);
      return {
        value: id,
        label: display.label,
        flag: display.flag,
      };
    });
  }, [viewBranches, cameras, loroBranches]);

  const watched = useWatch({ control: form.control });
  const values: EnrollPeopleWizardValues = {
    ...getDefaultEnrollPeopleWizardValues(),
    ...watched,
  };
  const selectedBranchOption = branchOptions.find(
    (b) => b.value === values.viewBranchId
  );
  const branchLabel = selectedBranchOption?.label ?? '';
  const branchFlag = selectedBranchOption?.flag;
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
        err instanceof Error
          ? err.message
          : t('pages.cameras.enroll.queueFailed');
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
        title={t('pages.cameras.enroll.title')}
        description={t('pages.cameras.enroll.description')}
        nav={nav}
        onSubmit={form.handleSubmit(handleSubmit, nav.handleInvalid)}
        isPending={isPending}
        submitLabel={t('pages.cameras.enroll.submit')}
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
            branchFlag={branchFlag}
            cameraLabel={cameraLabel}
          />
        )}
      </StepFormDialog>
    </Form>
  );
}
