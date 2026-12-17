'use client';

import { useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { FileText, UserRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { useApiClient } from '@/api/hooks';
import { uploadDocFile } from '@/api/endpoints/docs';
import type { UserListItem } from '@/api/endpoints/user';
import { IconField, IconInput } from '@/components/icon-field';
import { PersonAvatar } from '@/components/person-avatar';
import {
  FormOptionPicker,
  StepFormDialog,
  StepReviewList,
  useStepNavigation,
  type StepDefinition,
} from '@/components/step-form';
import { Button } from '@/components/ui/button';
import { FileDropZone } from '@/components/file-drop-zone';
import { getQueryErrorMessage } from '@/lib/api/query-error';

/** Attach a document to a person in two steps: details, then review. */
export function AttachDocumentDialog({
  open,
  onOpenChange,
  users,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  users: UserListItem[];
}) {
  const { t } = useTranslation('screens');
  const client = useApiClient();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [ownerUid, setOwnerUid] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isComplete = Boolean(title.trim() && file && ownerUid);
  const person = users.find((user) => String(user.uid) === ownerUid);

  const steps = useMemo<StepDefinition[]>(
    () => [
      { id: 'details', label: t('stepForm.details') },
      { id: 'review', label: t('stepForm.review') },
    ],
    [t]
  );
  const nav = useStepNavigation({
    steps,
    validateStep: (index) => {
      if (index !== 0 || isComplete) return true;
      toast.error(t('documents.requiredFields'));
      return false;
    },
  });

  async function upload(event: React.FormEvent) {
    event.preventDefault();
    if (!isComplete || !file) {
      toast.error(t('documents.requiredFields'));
      nav.jumpTo(0);
      return;
    }
    setUploading(true);
    try {
      const named = new File([file], title.trim(), { type: file.type });
      const uploaded = await uploadDocFile(client, named, 'document');
      if (uploaded.docId) {
        await client.patch(`/docs/${uploaded.docId}`, {
          title: title.trim(),
          ...(person?.clerkUserId ? { ownerClerkUserId: person.clerkUserId } : {}),
        });
      }
      toast.success(t('documents.uploaded'));
      onOpenChange(false);
      setTitle('');
      setFile(null);
      setOwnerUid('');
      await queryClient.invalidateQueries({ queryKey: ['docs', 'library'] });
    } catch (error: unknown) {
      toast.error(getQueryErrorMessage(error, t('documents.uploadFailed')));
    } finally {
      setUploading(false);
    }
  }

  return (
    <StepFormDialog
      open={open}
      onOpenChange={onOpenChange}
      icon={FileText}
      title={t('documents.attachDocument')}
      nav={nav}
      onSubmit={(event) => void upload(event)}
      isPending={uploading}
      contentClassName="sm:max-w-lg"
    >
      {nav.step === 0 && (
        <div className="grid gap-3">
          <IconField icon={FileText} label={t('forms.documents.title')}>
            <IconInput
              icon={FileText}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={t('forms.documents.titlePlaceholder')}
            />
          </IconField>
          <IconField icon={FileText} label={t('forms.documents.file')}>
            <FileDropZone
              onFiles={([dropped]) => setFile(dropped)}
              disabled={uploading}
              className="flex items-center gap-2 rounded-md border border-input bg-background px-3 py-1.5 text-sm"
            >
              <input
                ref={fileInputRef}
                type="file"
                className="sr-only"
                aria-label={t('forms.documents.fileAria')}
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              />
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="h-7 shrink-0 px-2.5 text-xs"
                onClick={() => fileInputRef.current?.click()}
              >
                {t('documents.chooseFile')}
              </Button>
              <span className="min-w-0 truncate text-muted-foreground">
                {file ? file.name : t('documents.noFileChosen')}
              </span>
            </FileDropZone>
          </IconField>
          <IconField icon={UserRound} label={t('forms.documents.person')}>
            <FormOptionPicker
              value={ownerUid}
              onValueChange={setOwnerUid}
              placeholder={t('forms.documents.personPlaceholder')}
              searchPlaceholder={t('forms.documents.personPlaceholder')}
              options={users.map((user) => {
                const name = [user.name, user.surname].filter(Boolean).join(' ');
                return {
                  value: String(user.uid),
                  label: name,
                  icon: (
                    <PersonAvatar
                      name={name}
                      photoURL={user.photoURL}
                      avatar={user.avatar}
                      className="size-5 shrink-0"
                    />
                  ),
                };
              })}
            />
          </IconField>
        </div>
      )}
      {nav.step === 1 && (
        <StepReviewList
          items={[
            { label: t('forms.documents.title'), value: title.trim() || null },
            { label: t('forms.documents.file'), value: file?.name ?? null },
            {
              label: t('forms.documents.person'),
              value: person ? [person.name, person.surname].filter(Boolean).join(' ') : null,
            },
          ]}
        />
      )}
    </StepFormDialog>
  );
}
