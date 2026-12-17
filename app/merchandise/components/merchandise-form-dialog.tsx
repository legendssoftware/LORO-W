'use client';

import { useEffect, useMemo, useState } from 'react';
import { Camera } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import { FileDropZone } from '@/components/file-drop-zone';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  StepFormDialog,
  StepReviewList,
  useStepNavigation,
  type StepDefinition,
} from '@/components/step-form';
import { useApiClient } from '@/api/hooks/use-api-client';
import { uploadFile } from '@/api/endpoints/upload';
import { useCreateJournalMutation, useUpdateJournalMutation } from '@/api/hooks/use-journals';
import type { Journal } from '@/api/types/journal';
import { getQueryErrorMessage } from '@/lib/api/query-error';
import {
  MERCHANDISE_PHOTO_TOO_LARGE,
  compressMerchandisePhoto,
  merchandisePhotoUploadMessage,
} from '@/app/merchandise/lib/compress-merchandise-photo';

interface FieldErrors {
  clientRef?: string;
  comments?: string;
  file?: string;
}

/** Client-side checks matching the mobile merchandise form. */
export function validateMerchandiseFields(input: {
  clientRef: string;
  comments: string;
  hasImage: boolean;
}): FieldErrors {
  const errors: FieldErrors = {};
  if (!input.clientRef.trim()) errors.clientRef = 'Client reference is required';
  const comments = input.comments.trim();
  if (!comments) errors.comments = 'Comments are required';
  else if (comments.length > 500) errors.comments = 'Comments must be 500 characters or fewer';
  if (!input.hasImage) errors.file = 'Image is required';
  return errors;
}

/** Create or edit a merchandise journal in two steps: details, then review. */
export function MerchandiseFormDialog({
  mode,
  journal = null,
  open,
  onOpenChange,
}: {
  mode: 'create' | 'edit';
  journal?: Journal | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation('screens');
  const client = useApiClient();
  const createMutation = useCreateJournalMutation();
  const updateMutation = useUpdateJournalMutation();
  const isEdit = mode === 'edit' && journal != null;
  const existingFileUrl = isEdit ? (journal.fileURL ?? null) : null;

  const [clientRef, setClientRef] = useState('');
  const [comments, setComments] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);

  function validate(): boolean {
    const nextErrors = validateMerchandiseFields({
      clientRef,
      comments,
      hasImage: Boolean(file || existingFileUrl),
    });
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  const steps = useMemo<StepDefinition[]>(
    () => [
      { id: 'details', label: t('stepForm.details') },
      { id: 'review', label: t('stepForm.review') },
    ],
    [t]
  );
  const nav = useStepNavigation({
    steps,
    mode,
    validateStep: (index) => index !== 0 || validate(),
  });

  useEffect(() => {
    if (!open) return;
    setClientRef(isEdit ? (journal.clientRef ?? '') : '');
    setComments(isEdit ? (journal.comments ?? '') : '');
    setFile(null);
    setPreviewUrl(existingFileUrl);
    setErrors({});
    setSubmitError(null);
    setIsCompressing(false);
  }, [open, isEdit, journal, existingFileUrl]);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(existingFileUrl);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file, existingFileUrl]);

  async function handlePhotoChange(next: File | null): Promise<boolean> {
    if (!next) {
      setFile(null);
      return true;
    }
    setIsCompressing(true);
    setSubmitError(null);
    try {
      const prepared = await compressMerchandisePhoto(next);
      setFile(prepared);
      setErrors((current) => ({ ...current, file: undefined }));
      return true;
    } catch (error) {
      setFile(null);
      setErrors((current) => ({
        ...current,
        file: error instanceof Error ? error.message : MERCHANDISE_PHOTO_TOO_LARGE,
      }));
      return false;
    } finally {
      setIsCompressing(false);
    }
  }

  async function submitCreate() {
    if (!file) return;
    try {
      const photo = await compressMerchandisePhoto(file);
      const fileURL = await uploadFile(client, photo);
      await createMutation.mutateAsync({
        clientRef: clientRef.trim(),
        comments: comments.trim(),
        fileURL,
      });
      onOpenChange(false);
    } catch (error) {
      setSubmitError(
        merchandisePhotoUploadMessage(
          getQueryErrorMessage(error, 'Could not create merchandise'),
          'Could not create merchandise',
        ),
      );
    }
  }

  async function submitEdit(current: Journal) {
    const payload: { clientRef?: string; comments?: string; fileURL?: string } = {};
    const nextRef = clientRef.trim();
    const nextComments = comments.trim();
    if (nextRef !== (current.clientRef ?? '')) payload.clientRef = nextRef;
    if (nextComments !== (current.comments ?? '')) payload.comments = nextComments;
    try {
      if (file) {
        const photo = await compressMerchandisePhoto(file);
        payload.fileURL = await uploadFile(client, photo);
      }
      if (Object.keys(payload).length === 0) {
        onOpenChange(false);
        return;
      }
      await updateMutation.mutateAsync({ ref: current.uid, payload });
      onOpenChange(false);
    } catch (error) {
      setSubmitError(
        merchandisePhotoUploadMessage(
          getQueryErrorMessage(error, 'Could not update merchandise'),
          'Could not update merchandise',
        ),
      );
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!validate()) {
      nav.jumpTo(0);
      return;
    }
    setSubmitError(null);
    if (isEdit) await submitEdit(journal);
    else await submitCreate();
  }

  const pending = createMutation.isPending || updateMutation.isPending || isCompressing;
  const idPrefix = isEdit ? 'edit-merchandise' : 'merchandise';

  return (
    <StepFormDialog
      open={open}
      onOpenChange={onOpenChange}
      icon={Camera}
      title={isEdit ? t('chrome.merchandise.edit') : t('chrome.merchandise.new')}
      nav={nav}
      onSubmit={(event) => void handleSubmit(event)}
      isPending={pending}
      contentClassName="sm:max-w-lg"
    >
      <div className="space-y-4">
        {nav.step === 0 && (
          <>
            <div className="space-y-1.5">
              <Label htmlFor={`${idPrefix}-client-ref`}>Client reference</Label>
              <Input
                id={`${idPrefix}-client-ref`}
                value={clientRef}
                onChange={(event) => setClientRef(event.target.value)}
                placeholder="CLT123456"
              />
              {errors.clientRef ? (
                <p className="text-xs text-destructive">{errors.clientRef}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${idPrefix}-comments`}>Comments</Label>
              <Textarea
                id={`${idPrefix}-comments`}
                value={comments}
                onChange={(event) => setComments(event.target.value)}
                rows={5}
                maxLength={500}
                placeholder="What did you see in store?"
              />
              <p className="text-xs text-muted-foreground">{comments.trim().length}/500</p>
              {errors.comments ? (
                <p className="text-xs text-destructive">{errors.comments}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${idPrefix}-image`}>Photo</Label>
              <FileDropZone
                accept="image/*"
                disabled={isCompressing || pending}
                onFiles={([dropped]) => void handlePhotoChange(dropped)}
              >
                <Input
                  id={`${idPrefix}-image`}
                  type="file"
                  accept="image/*"
                  onChange={(event) => {
                    const input = event.currentTarget;
                    void handlePhotoChange(input.files?.[0] ?? null).then((accepted) => {
                      if (!accepted) input.value = '';
                    });
                  }}
                  disabled={isCompressing || pending}
                />
              </FileDropZone>
              {isCompressing ? (
                <p className="text-xs text-muted-foreground">{t('chrome.merchandise.preparingPhoto')}</p>
              ) : null}
              {errors.file ? <p className="text-xs text-destructive">{errors.file}</p> : null}
            </div>
          </>
        )}
        {nav.step === 1 && (
          <StepReviewList
            items={[
              { label: 'Client reference', value: clientRef.trim() || null },
              { label: 'Comments', value: comments.trim() || null },
              { label: 'Photo', value: file?.name ?? (existingFileUrl ? 'Current photo' : null) },
            ]}
          />
        )}
        {previewUrl ? (
          <img
            src={previewUrl}
            alt="Merchandise attachment"
            className="h-40 w-full rounded-md object-cover"
          />
        ) : null}
        {submitError ? <p className="text-sm text-destructive">{submitError}</p> : null}
      </div>
    </StepFormDialog>
  );
}
