'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Download, FileText, HardDrive, Loader2Icon, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import type { LibraryDocument } from '@/api/endpoints/documents-library';
import { useDeleteDocumentMutation } from '@/api/hooks/use-documents-library';
import {
  DetailFieldRow,
  DETAIL_FIELD_GRID_CLASS,
} from '@/components/detail-dialog/detail-dialog-primitives';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { getQueryErrorMessage } from '@/lib/api/query-error';
import { DIALOG_MOBILE_WIDTH_CLASS } from '@/lib/dialog-width';
import { canPreviewImage, documentKind, formatFileSize } from '../lib/document-filters';

const PREVIEW_DIALOG_CLASS =
  `flex h-[80vh] ${DIALOG_MOBILE_WIDTH_CLASS} flex-col gap-4 overflow-hidden p-6 pt-12 pr-14 md:w-[75vw] md:max-w-[75vw]`;

/** Office Online renders Word and Excel files; the file URL must be publicly reachable. */
function officeViewerUrl(fileUrl: string): string {
  return `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(fileUrl)}`;
}

/** Shows a document with Download, Delete (when allowed), and Close. */
export function DocumentPreviewDialog({
  doc,
  onOpenChange,
  canDelete,
}: {
  doc: LibraryDocument | null;
  onOpenChange: (open: boolean) => void;
  canDelete: boolean;
}) {
  const { t } = useTranslation('screens');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const deleteMutation = useDeleteDocumentMutation();
  const title = doc?.title ?? t('documents.untitled');
  const kind = doc ? documentKind(doc) : 'other';
  const isDeletable = Boolean(doc && (doc.source === 'bucket' ? doc.objectPath : typeof doc.uid === 'number'));

  async function handleDelete() {
    if (!doc) return;
    try {
      await deleteMutation.mutateAsync(doc);
      toast.success(t('documents.deleted'));
      setConfirmOpen(false);
      onOpenChange(false);
    } catch (error: unknown) {
      toast.error(getQueryErrorMessage(error, t('documents.deleteFailed')));
    }
  }

  function renderPreview() {
    const frameClass = 'size-full rounded-lg border border-border bg-white';
    if (doc?.url && canPreviewImage(doc)) {
      return (
        <div className="relative size-full overflow-hidden rounded-lg border border-border bg-muted/30">
          <Image src={doc.url} alt={title} fill unoptimized sizes="75vw" className="object-contain p-2" />
        </div>
      );
    }
    if (doc?.url && kind === 'pdf') {
      return <iframe title={title} src={`${doc.url}#view=FitH`} className={frameClass} />;
    }
    if (doc?.url && (kind === 'word' || kind === 'spreadsheet')) {
      return <iframe title={title} src={officeViewerUrl(doc.url)} className={frameClass} />;
    }
    return (
      <div className="flex size-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border text-muted-foreground">
        <FileText className="size-8" aria-hidden />
        <p className="text-sm">{t('documents.noPreview')}</p>
      </div>
    );
  }

  return (
    <>
      <Dialog open={doc !== null} onOpenChange={onOpenChange}>
        <DialogContent className={PREVIEW_DIALOG_CLASS}>
          <DialogHeader>
            <DialogTitle className="truncate pr-8">{title}</DialogTitle>
            <DialogDescription>
              {doc?.source === 'bucket' ? t('documents.bucket') : t('documents.library')}
            </DialogDescription>
          </DialogHeader>
          <div className={DETAIL_FIELD_GRID_CLASS}>
            <DetailFieldRow label={t('documents.typeLabel')} value={t(`documents.kinds.${kind}`)} icon={FileText} />
            <DetailFieldRow label={t('documents.sizeLabel')} value={formatFileSize(doc?.fileSize) ?? '—'} icon={HardDrive} />
          </div>
          <div className="min-h-0 flex-1">{renderPreview()}</div>
          <DialogFooter className="gap-2">
            {canDelete && isDeletable ? (
              <Button type="button" variant="destructive" className="gap-2 sm:mr-auto" onClick={() => setConfirmOpen(true)}>
                <Trash2 className="size-4" aria-hidden />
                {t('actions.delete')}
              </Button>
            ) : null}
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t('actions.close')}
            </Button>
            {doc?.url ? (
              <Button
                type="button"
                className="gap-2"
                onClick={() => window.open(doc.url, '_blank', 'noopener,noreferrer')}
              >
                <Download className="size-4" aria-hidden />
                {t('documents.download')}
              </Button>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('documents.deleteTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('documents.deleteDescription', { title })}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>{t('actions.cancel')}</AlertDialogCancel>
            <Button variant="destructive" onClick={() => void handleDelete()} disabled={deleteMutation.isPending}>
              {deleteMutation.isPending ? <Loader2Icon className="size-4 animate-spin" aria-hidden /> : t('actions.delete')}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
