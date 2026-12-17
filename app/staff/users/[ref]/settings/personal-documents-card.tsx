'use client';

import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import toast from 'react-hot-toast';
import { FileText, Loader2Icon, Upload, UploadCloud, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FileDropZone } from '@/components/file-drop-zone';
import { DocumentPreviewDialog } from '@/app/documents/components/document-preview-dialog';
import type { LibraryDocument } from '@/api/endpoints/documents-library';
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
import {
  PersonalDocumentTypeDialog,
  type PersonalDocumentAssignment,
} from './personal-document-type-dialog';

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPT = 'application/pdf,image/*';
/** Picker target when the user chooses the document type in the dialog after picking. */
const AUTO_SLOT = 'auto';
type PickerTarget = PersonalDocumentSlotId | typeof AUTO_SLOT;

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
  const [activeSlot, setActiveSlot] = useState<PickerTarget | null>(null);
  const [pendingSlot, setPendingSlot] = useState<PersonalDocumentSlotId | null>(null);
  const [queuedFiles, setQueuedFiles] = useState<File[]>([]);
  const [batchId, setBatchId] = useState(0);
  const [isSavingBatch, setIsSavingBatch] = useState(false);

  const [viewing, setViewing] = useState<LibraryDocument | null>(null);

  const bySlot = new Map<
    PersonalDocumentSlotId,
    { uid: number; title: string; url: string; mimeType?: string }
  >();
  for (const doc of docsQuery.data ?? []) {
    const slotId = personalDocumentSlotId(doc);
    if (!slotId || bySlot.has(slotId)) continue;
    const url = typeof doc.url === 'string' ? doc.url : '';
    bySlot.set(slotId, {
      uid: doc.uid,
      title: doc.title?.trim() || t('chrome.staff.settings.personalDocuments.untitled'),
      url,
      mimeType: doc.mimeType ?? undefined,
    });
  }

  function openPicker(target: PickerTarget) {
    if (!clerkUserId) {
      toast.error(t('chrome.staff.settings.personalDocuments.needsClerk'));
      return;
    }
    setActiveSlot(target);
    if (inputRef.current) {
      // Set directly: state would not be applied before the synchronous click below.
      inputRef.current.multiple = target === AUTO_SLOT;
      inputRef.current.click();
    }
  }

  /** Uploads one file into a slot, then drops the file it replaces. */
  async function uploadToSlot(slotId: PersonalDocumentSlotId, file: File) {
    if (!clerkUserId) {
      toast.error(t('chrome.staff.settings.personalDocuments.needsClerk'));
      return;
    }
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

  /** Files picked or dropped on the general zone wait for the user to choose a type. */
  function queueFiles(files: File[]) {
    if (!clerkUserId) {
      toast.error(t('chrome.staff.settings.personalDocuments.needsClerk'));
      return;
    }
    const accepted = files.filter((file) => file.size <= MAX_BYTES);
    if (accepted.length < files.length) {
      toast.error(t('chrome.staff.settings.personalDocuments.tooLarge'));
    }
    if (accepted.length === 0) return;
    setBatchId((id) => id + 1);
    setQueuedFiles(accepted);
  }

  /** Saves each queued file under the type the user chose, one at a time. */
  async function saveQueued(assignments: PersonalDocumentAssignment[]) {
    setIsSavingBatch(true);
    try {
      for (const { file, slotId } of assignments) {
        await uploadToSlot(slotId, file);
      }
    } finally {
      setIsSavingBatch(false);
      setQueuedFiles([]);
    }
  }

  async function onPicked(files: File[]) {
    const target = activeSlot;
    setActiveSlot(null);
    if (files.length === 0 || !target) return;
    if (target === AUTO_SLOT) {
      queueFiles(files);
      return;
    }
    await uploadToSlot(target, files[0]);
  }

  async function onRemove(docId: number) {
    try {
      await removeMutation.mutateAsync(docId);
      toast.success(t('chrome.staff.settings.personalDocuments.removed'));
    } catch (error) {
      toast.error(errorText(error, t('chrome.staff.settings.personalDocuments.couldNotRemove')));
    }
  }

  const busy = uploadMutation.isPending || removeMutation.isPending || isSavingBatch;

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
        accept={ACCEPT}
        className="hidden"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = '';
          void onPicked(files);
        }}
      />
      {docsQuery.isLoading ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2Icon className="size-4 animate-spin" />
          {t('chrome.staff.settings.personalDocuments.loading')}
        </p>
      ) : (
        <>
        <FileDropZone
          accept={ACCEPT}
          maxBytes={MAX_BYTES}
          multiple
          disabled={busy}
          onFiles={queueFiles}
          className="mb-2"
        >
          <button
            type="button"
            disabled={busy}
            onClick={() => openPicker(AUTO_SLOT)}
            className="flex w-full flex-col items-center gap-1 rounded-lg border border-dashed border-muted-foreground/30 bg-muted/40 px-4 py-5 text-center transition-colors hover:border-primary/50 hover:bg-muted/60 disabled:pointer-events-none disabled:opacity-50"
          >
            <UploadCloud className="size-5 text-primary" />
            <span className="text-sm font-medium">
              {t('chrome.staff.settings.personalDocuments.dropAnywhere')}
            </span>
            <span className="text-xs text-muted-foreground">
              {t('chrome.staff.settings.personalDocuments.dropAnywhereHint')}
            </span>
          </button>
        </FileDropZone>
        <ul className="divide-y divide-border">
          {PERSONAL_DOCUMENT_SLOTS.map((slot) => {
            const current = bySlot.get(slot.id);
            return (
              <li key={slot.id}>
                <FileDropZone
                  accept={ACCEPT}
                  maxBytes={MAX_BYTES}
                  disabled={busy}
                  onFiles={([file]) => void uploadToSlot(slot.id, file)}
                  className="flex items-center justify-between gap-3 py-3"
                >
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-sm font-medium">
                    {t(`chrome.staff.settings.personalDocuments.slots.${slot.id}`)}
                  </p>
                  {current ? (
                    <span className="inline-flex max-w-full items-center rounded-full border border-border bg-muted text-xs">
                      <button
                        type="button"
                        className="flex min-w-0 items-center gap-1.5 rounded-l-full py-1 pl-3 pr-2 hover:bg-accent"
                        title={current.title}
                        onClick={() =>
                          setViewing({
                            uid: current.uid,
                            title: current.title,
                            url: current.url,
                            mimeType: current.mimeType,
                            source: 'library',
                          })
                        }
                      >
                        <FileText className="size-3.5 shrink-0 text-muted-foreground" />
                        <span className="max-w-48 truncate">{current.title}</span>
                      </button>
                      <button
                        type="button"
                        aria-label={t('chrome.staff.settings.personalDocuments.remove')}
                        disabled={busy}
                        className="mr-1 flex size-5 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-destructive hover:text-white disabled:pointer-events-none disabled:opacity-50"
                        onClick={() => void onRemove(current.uid)}
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      {t('chrome.staff.settings.personalDocuments.empty')}
                    </p>
                  )}
                </div>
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
                </FileDropZone>
              </li>
            );
          })}
        </ul>
        </>
      )}
      <PersonalDocumentTypeDialog
        key={batchId}
        files={queuedFiles}
        occupied={new Set(bySlot.keys())}
        busy={isSavingBatch}
        onCancel={() => setQueuedFiles([])}
        onConfirm={(assignments) => void saveQueued(assignments)}
      />
      <DocumentPreviewDialog
        doc={viewing}
        onOpenChange={(open) => {
          if (!open) setViewing(null);
        }}
        canDelete={false}
      />
    </section>
  );
}
