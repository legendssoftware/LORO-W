'use client';

import { useTranslation } from 'react-i18next';
import { useState, useEffect, useRef } from 'react';
import { StepFormDialog, useStepNavigation } from '@/components/step-form';
import {
  useSessionSync,
  useBranches,
  useCreateLeadMutation,
  useApiClient,
  getBranchDisplayLabel,
} from '@/api/hooks';
import { uploadFile } from '@/api/endpoints/upload';
import { HandshakeIcon } from '@/lib/icons';
import toast from 'react-hot-toast';
import {
  LeadFormBody,
  createDefaultLeadForm,
  DEFAULT_LEAD_FORM_COLLAPSED,
  LEAD_FORM_STEPS,
  formStateToCreatePayload,
  type CreateLeadModalInitialValues,
  type LeadFormCollapsedKey,
  type LeadFormCollapsedState,
  type LeadFormState,
} from './lead-form-shared';

export type { CreateLeadModalInitialValues };

export interface CreateLeadModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (createdLead?: { uid: number }) => void;
  initialValues?: CreateLeadModalInitialValues;
}

export function CreateLeadModal({
  open,
  onOpenChange,
  onSuccess,
  initialValues,
}: CreateLeadModalProps) {
  const { t } = useTranslation('screens');
  const { backendUserData } = useSessionSync();
  const sessionBranchUid = backendUserData?.branch?.uid ?? null;

  const [form, setForm] = useState<LeadFormState>(() =>
    createDefaultLeadForm(sessionBranchUid)
  );
  const [validationError, setValidationError] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [attachmentFiles, setAttachmentFiles] = useState<File[]>([]);
  const [collapsed, setCollapsed] = useState<LeadFormCollapsedState>(
    DEFAULT_LEAD_FORM_COLLAPSED
  );
  const imageInputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);

  const client = useApiClient();
  const { data: branches = [] } = useBranches({ enabled: open });
  const createMutation = useCreateLeadMutation();

  const hasSessionBranch = sessionBranchUid != null;
  const effectiveBranchUid = form.branchUid ?? sessionBranchUid;

  useEffect(() => {
    if (open) {
      const base = createDefaultLeadForm(sessionBranchUid);
      const merged = initialValues
        ? {
            ...base,
            ...initialValues,
            branchUid:
              (initialValues.branchUid as number | null | undefined) ??
              sessionBranchUid,
          }
        : base;
      setForm(merged as LeadFormState);
      setValidationError(null);
      setImageFile(null);
      setImagePreview(null);
      setAttachmentFiles([]);
    }
  }, [open, sessionBranchUid, initialValues]);

  useEffect(() => {
    if (!imageFile) {
      setImagePreview(null);
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  function validate(): boolean {
    if (initialValues != null) {
      setValidationError(null);
      return true;
    }
    const hasName = (form.name ?? '').trim() !== '';
    const hasEmail = (form.email ?? '').trim() !== '';
    const hasPhone = (form.phone ?? '').trim() !== '';
    if (!hasName && !hasEmail && !hasPhone) {
      setValidationError(t('leads.needContact'));
      return false;
    }
    if (effectiveBranchUid == null) {
      setValidationError(t('leads.selectBranch'));
      return false;
    }
    setValidationError(null);
    return true;
  }

  async function handleSubmit() {
    if (!validate()) {
      nav.jumpTo(0);
      return;
    }

    let imageUrl: string | undefined;
    const attachmentUrls: string[] = [];

    try {
      for (const file of attachmentFiles) {
        try {
          const url = await uploadFile(client, file);
          attachmentUrls.push(url);
        } catch {
          // Continue with others (APK behavior)
        }
      }
      if (imageFile) {
        try {
          imageUrl = await uploadFile(client, imageFile);
        } catch (err) {
          toast.error(
            err instanceof Error ? err.message : 'Image upload failed. Creating lead without image.'
          );
        }
      }

      const branchUid = effectiveBranchUid ?? sessionBranchUid;
      const payload = formStateToCreatePayload(form, {
        branchUid: branchUid!,
        ...(imageUrl && { imageUrl }),
        ...(attachmentUrls.length > 0 && { attachmentUrls }),
      });

      const result = await createMutation.mutateAsync(payload);
      toast.success(t('leads.leadCreated'));
      onOpenChange(false);
      const createdLead = result?.data?.uid != null ? { uid: result.data.uid } : undefined;
      onSuccess?.(createdLead);
    } catch (err: unknown) {
      const axiosData =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data
          : undefined;
      const message =
        typeof axiosData?.message === 'string'
          ? axiosData.message
          : 'Failed to create lead. Please try again.';
      toast.error(message);
    }
  }

  const canSubmit =
    initialValues != null
      ? !createMutation.isPending
      : effectiveBranchUid != null &&
        ((form.name ?? '').trim() !== '' ||
          (form.email ?? '').trim() !== '' ||
          (form.phone ?? '').trim() !== '') &&
        !createMutation.isPending;

  const nav = useStepNavigation({
    steps: LEAD_FORM_STEPS,
    mode: 'create',
    validateStep: (index) => index !== 0 || validate(),
  });

  function toggleSection(key: LeadFormCollapsedKey) {
    setCollapsed((c) => ({ ...c, [key]: !c[key] }));
  }

  const displayImageSrc = imagePreview;

  return (
    <StepFormDialog
      open={open}
      onOpenChange={onOpenChange}
      icon={HandshakeIcon}
      title={t('leads.createLead')}
      description={t('leads.createDescription')}
      nav={nav}
      onSubmit={(event) => {
        event.preventDefault();
        void handleSubmit();
      }}
      isPending={createMutation.isPending}
      submitDisabled={!canSubmit}
      submitLabel={t('leads.createLead')}
    >
        <LeadFormBody
          visibleSections={LEAD_FORM_STEPS[nav.step]?.sections}
          form={form}
          setForm={setForm}
          collapsed={collapsed}
          toggleSection={toggleSection}
          idPrefix="create-lead"
          displayImageSrc={displayImageSrc}
          imageInputRef={imageInputRef}
          onImageInputChange={(file) => setImageFile(file)}
          onClearImageSelection={() => {
            setImageFile(null);
            if (imageInputRef.current) imageInputRef.current.value = '';
          }}
          attachmentFiles={attachmentFiles}
          attachmentInputRef={attachmentInputRef}
          onAttachmentFilesAdded={(files) =>
            setAttachmentFiles((prev) => [...prev, ...files])
          }
          onRemovePendingAttachment={(index) =>
            setAttachmentFiles((prev) => prev.filter((_, j) => j !== index))
          }
          showBranchPicker={!hasSessionBranch}
          branches={branches}
          effectiveBranchUid={effectiveBranchUid}
          getBranchDisplayLabel={getBranchDisplayLabel}
          validationError={validationError}
        />
    </StepFormDialog>
  );
}
