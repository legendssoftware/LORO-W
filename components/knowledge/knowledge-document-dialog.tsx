'use client';

import { useState } from 'react';
import { isAxiosError } from 'axios';
import { Eye, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import {
  useAcknowledgeKnowledgeMutation,
  useKnowledgeDocument,
  useOpenKnowledgeFile,
} from '@/api/hooks/use-knowledge';
import { KnowledgeAckBadge } from '@/components/knowledge/knowledge-ack-badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useFormatDate } from '@/lib/i18n/use-format-date';

type KnowledgeDocumentDialogProps = {
  documentUid: number | null;
  onOpenChange: (open: boolean) => void;
};

/** Document detail: open the PDF, review version history, and acknowledge the current version. */
export function KnowledgeDocumentDialog({ documentUid, onOpenChange }: KnowledgeDocumentDialogProps) {
  const { t } = useTranslation('screens');
  const formatDate = useFormatDate();
  const detail = useKnowledgeDocument(documentUid);
  const { open: openFile, isPending: isOpening } = useOpenKnowledgeFile();
  const acknowledge = useAcknowledgeKnowledgeMutation();
  const [confirmed, setConfirmed] = useState(false);

  const document = detail.data;
  const version = document?.currentVersion ?? null;
  const needsAck = document?.ackStatus === 'required';

  async function handleOpen(versionUid?: number) {
    if (!document) return;
    try {
      await openFile(document.uid, versionUid);
    } catch {
      toast.error(t('knowledge.errors.openFailed'));
    }
  }

  function handleAcknowledge() {
    if (!document || !version) return;
    acknowledge.mutate(
      { uid: document.uid, versionUid: version.uid },
      {
        onSuccess: () => {
          toast.success(t('knowledge.acknowledge.success'));
          setConfirmed(false);
        },
        onError: (error) => {
          const stale = isAxiosError(error) && error.response?.status === 409;
          toast.error(stale ? t('knowledge.acknowledge.stale') : t('knowledge.errors.ackFailed'));
          if (stale) void detail.refetch();
        },
      }
    );
  }

  return (
    <Dialog
      open={documentUid != null}
      onOpenChange={(open) => {
        if (!open) setConfirmed(false);
        onOpenChange(open);
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-start gap-2 pr-6">
            <FileText className="mt-0.5 size-5 shrink-0 text-violet-600" aria-hidden />
            <span>{document?.title ?? '…'}</span>
          </DialogTitle>
          <DialogDescription>
            {document
              ? [
                  document.departmentName,
                  version?.versionLabel,
                  version ? t('knowledge.updated', { date: formatDate(new Date(version.publishedAt), 'dd MMM yyyy') }) : null,
                ]
                  .filter(Boolean)
                  .join(' · ')
              : null}
          </DialogDescription>
        </DialogHeader>

        {document ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <KnowledgeAckBadge status={document.ackStatus} />
              {document.code ? <span className="text-xs text-muted-foreground">{document.code}</span> : null}
            </div>
            {document.description ? <p className="text-sm text-muted-foreground">{document.description}</p> : null}

            {version ? (
              <Button
                type="button"
                className="bg-violet-600 text-white hover:bg-violet-700"
                onClick={() => void handleOpen()}
                disabled={isOpening}
              >
                <Eye className="mr-2 size-4" aria-hidden />
                {t('knowledge.viewPdf')}
              </Button>
            ) : (
              <p className="text-sm text-muted-foreground">{t('knowledge.noFile')}</p>
            )}

            {document.requiresAcknowledgement && version ? (
              <div className="rounded-lg border border-border p-4">
                <h3 className="text-sm font-medium">{t('knowledge.acknowledge.title')}</h3>
                {needsAck ? (
                  <>
                    <div className="mt-3 flex items-start gap-2">
                      <Checkbox
                        id="knowledge-ack"
                        checked={confirmed}
                        disabled={!document.hasViewedCurrentVersion}
                        onCheckedChange={(checked) => setConfirmed(checked === true)}
                      />
                      <Label htmlFor="knowledge-ack" className="text-sm font-normal leading-snug">
                        {t('knowledge.acknowledge.checkbox', { title: document.title, version: version.versionLabel })}
                      </Label>
                    </div>
                    {!document.hasViewedCurrentVersion ? (
                      <p className="mt-2 text-xs text-muted-foreground">{t('knowledge.acknowledge.openFirst')}</p>
                    ) : null}
                    <Button
                      type="button"
                      className="mt-3 w-full"
                      disabled={!confirmed || !document.hasViewedCurrentVersion || acknowledge.isPending}
                      onClick={handleAcknowledge}
                    >
                      {t('knowledge.acknowledge.confirm')}
                    </Button>
                  </>
                ) : document.acknowledgedAt ? (
                  <p className="mt-2 text-sm text-emerald-700 dark:text-emerald-400">
                    {t('knowledge.acknowledge.done', {
                      date: formatDate(new Date(document.acknowledgedAt), 'dd MMM yyyy HH:mm'),
                    })}
                  </p>
                ) : null}
              </div>
            ) : null}

            {document.versions.length > 1 ? (
              <>
                <Separator />
                <div className="space-y-2">
                  <h3 className="text-sm font-medium">{t('knowledge.versionHistory')}</h3>
                  <ul className="space-y-2">
                    {document.versions.map((v) => (
                      <li key={v.uid} className="flex items-start justify-between gap-3 text-sm">
                        <div>
                          <span className="font-medium">{v.versionLabel}</span>
                          <span className="ml-2 text-muted-foreground">
                            {formatDate(new Date(v.publishedAt), 'dd MMM yyyy')}
                          </span>
                          {v.changeSummary ? <p className="text-xs text-muted-foreground">{v.changeSummary}</p> : null}
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => void handleOpen(v.uid)}
                          aria-label={`${t('knowledge.viewPdf')} ${v.versionLabel}`}
                        >
                          <Eye className="size-4" aria-hidden />
                        </Button>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            ) : null}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
