'use client';

import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Download, Loader2Icon, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  PERSONAL_DOCUMENT_SLOTS,
  personalDocumentSlotId,
  slotDocType,
  type PersonalDocumentSlotId,
} from '@/lib/user-form/personal-documents';
import {
  useEmployeePersonalDocs,
  useRemovePersonalDocument,
  useUploadPersonalDocument,
} from '@/api/hooks/use-personal-documents';

const MAX_BYTES = 5 * 1024 * 1024;

function errorText(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === 'string' && message.trim()) return message;
    if (Array.isArray(message)) {
      return message.filter((item) => typeof item === 'string').join(', ');
    }
  }
  if (error instanceof Error && error.message.trim()) return error.message;
  return fallback;
}

export function PersonalDocumentsCard({
  userRef,
  clerkUserId,
}: {
  userRef: string;
  clerkUserId: string | null;
}) {
  const { t } = useTranslation('screens');
  const docsQuery = useEmployeePersonalDocs(userRef);
  const uploadMutation = useUploadPersonalDocument(userRef);
  const removeMutation = useRemovePersonalDocument(userRef);
  const inputRef = useRef<HTMLInputElement>(null);
  const [activeSlot, setActiveSlot] = useState<PersonalDocumentSlotId | null>(null);
  const [pendingSlot, setPendingSlot] = useState<PersonalDocumentSlotId | null>(null);

  const bySlot = new Map<PersonalDocumentSlotId, { uid: number; title: string; url: string }>();
  for (const doc of docsQuery.data ?? []) {
    const slotId = personalDocumentSlotId(doc);
    if (!slotId || bySlot.has(slotId)) continue;
    const url = typeof doc.url === 'string' ? doc.url : '';
    bySlot.set(slotId, {
      uid: doc.uid,
      title: doc.title?.trim() || t('chrome.staff.settings.personalDocuments.untitled'),
      url,
    });
  }

  function openPicker(slotId: PersonalDocumentSlotId) {
    if (!clerkUserId) {
      toast.error(t('chrome.staff.settings.personalDocuments.needsClerk'));
      return;
    }
    setActiveSlot(slotId);
    inputRef.current?.click();
  }

  async function onFile(file: File | undefined) {
    const slotId = activeSlot;
    setActiveSlot(null);
    if (!file || !slotId || !clerkUserId) return;
    if (file.size > MAX_BYTES) {
      toast.error(t('chrome.staff.settings.personalDocuments.tooLarge'));
      return;
    }
    const existing = bySlot.get(slotId);
    setPendingSlot(slotId);
    try {
      await uploadMutation.mutateAsync({
        file,
        link: {
          ownerClerkUserId: clerkUserId,
          docType: slotDocType(slotId),
          title: file.name,
          metadata: {
            personalDocumentType: slotId,
            source: 'staff-settings',
          },
        },
      });
      toast.success(t('chrome.staff.settings.personalDocuments.saved'));
    } catch (error) {
      toast.error(errorText(error, t('chrome.staff.settings.personalDocuments.couldNotSave')));
      return;
    } finally {
      setPendingSlot(null);
    }
    if (!existing) return;
    try {
      await removeMutation.mutateAsync(existing.uid);
    } catch (error) {
      toast.error(errorText(error, t('chrome.staff.settings.personalDocuments.couldNotRemove')));
    }
  }

  async function onRemove(docId: number) {
    try {
      await removeMutation.mutateAsync(docId);
      toast.success(t('chrome.staff.settings.personalDocuments.removed'));
    } catch (error) {
      toast.error(errorText(error, t('chrome.staff.settings.personalDocuments.couldNotRemove')));
    }
  }

  const busy = uploadMutation.isPending || removeMutation.isPending;

  return (
    <section className="rounded-lg border border-border bg-background p-4 sm:p-6">
      <div className="mb-4 space-y-1">
        <h2 className="text-base font-semibold">{t('chrome.staff.settings.sections.personalDocuments')}</h2>
        <p className="text-sm text-muted-foreground">
          {t('chrome.staff.settings.sections.personalDocumentsDesc')}
        </p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,image/*"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          void onFile(file);
        }}
      />
      {docsQuery.isLoading ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2Icon className="size-4 animate-spin" />
          {t('chrome.staff.settings.personalDocuments.loading')}
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {PERSONAL_DOCUMENT_SLOTS.map((slot) => {
            const current = bySlot.get(slot.id);
            return (
              <li key={slot.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium">
                    {t(`chrome.staff.settings.personalDocuments.slots.${slot.id}`)}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {current?.title ?? t('chrome.staff.settings.personalDocuments.empty')}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {current?.url ? (
                    <Button type="button" size="sm" variant="outline" asChild>
                      <a href={current.url} target="_blank" rel="noreferrer">
                        <Download className="size-4" />
                        {t('chrome.staff.settings.personalDocuments.open')}
                      </a>
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => openPicker(slot.id)}
                  >
                    {busy && pendingSlot === slot.id ? (
                      <Loader2Icon className="size-4 animate-spin" />
                    ) : (
                      <Upload className="size-4" />
                    )}
                    {current
                      ? t('chrome.staff.settings.personalDocuments.replace')
                      : t('chrome.staff.settings.personalDocuments.upload')}
                  </Button>
                  {current ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      disabled={busy}
                      onClick={() => void onRemove(current.uid)}
                    >
                      <Trash2 className="size-4" />
                      {t('chrome.staff.settings.personalDocuments.remove')}
                    </Button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
