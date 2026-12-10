'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { useApiClient } from '@/api/hooks/use-api-client';
import { downloadKnowledgeComplianceCsv } from '@/api/endpoints/knowledge';
import { useKnowledgeCompliance, useKnowledgeComplianceOverview } from '@/api/hooks/use-knowledge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { getQueryErrorMessage } from '@/lib/api/query-error';
import { useFormatDate } from '@/lib/i18n/use-format-date';
import { KnowledgeComplianceRadial } from './knowledge-compliance-radial';

export function KnowledgeCompliancePanel() {
  const { t } = useTranslation('screens');
  const formatDate = useFormatDate();
  const client = useApiClient();
  const overview = useKnowledgeComplianceOverview();
  const [selectedUid, setSelectedUid] = useState<number | null>(null);
  const detail = useKnowledgeCompliance(selectedUid);
  const [isExporting, setIsExporting] = useState(false);

  const formatStamp = (value: string | null) =>
    value ? formatDate(new Date(value), 'dd MMM yyyy HH:mm') : t('knowledge.settings.complianceView.notYet');

  async function exportCsv() {
    setIsExporting(true);
    try {
      const blob = await downloadKnowledgeComplianceCsv(client);
      const url = URL.createObjectURL(blob);
      const link = window.document.createElement('a');
      link.href = url;
      link.download = `knowledge-compliance-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(getQueryErrorMessage(error));
    } finally {
      setIsExporting(false);
    }
  }

  const items = overview.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button type="button" variant="outline" size="sm" onClick={() => void exportCsv()} disabled={isExporting || items.length === 0}>
          <Download className="mr-2 size-4" aria-hidden />
          {isExporting ? t('actions.exporting') : t('knowledge.settings.complianceView.export')}
        </Button>
      </div>

      {overview.isLoading ? (
        <p className="text-sm text-muted-foreground">{t('actions.loading')}</p>
      ) : items.length === 0 ? (
        <p className="rounded-lg border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
          {t('knowledge.settings.complianceView.empty')}
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <Card key={item.documentUid} className="flex flex-col gap-2 p-4">
              <div>
                <h3 className="font-medium leading-snug">{item.title}</h3>
                <p className="text-xs text-muted-foreground">
                  {[item.departmentName, item.versionLabel].filter(Boolean).join(' · ')}
                </p>
              </div>
              <KnowledgeComplianceRadial acknowledged={item.acknowledgedCount} pending={item.pendingCount} />
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-muted-foreground">
                  {t('knowledge.settings.complianceView.progress', {
                    acknowledged: item.acknowledgedCount,
                    total: item.totalAudience,
                  })}
                </span>
                <Button type="button" size="sm" variant="ghost" onClick={() => setSelectedUid(item.documentUid)}>
                  {t('knowledge.settings.complianceView.details')}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={selectedUid != null} onOpenChange={(open) => !open && setSelectedUid(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{detail.data?.title ?? '…'}</DialogTitle>
            <DialogDescription>
              {detail.data
                ? t('knowledge.settings.complianceView.progress', {
                    acknowledged: detail.data.acknowledgedCount,
                    total: detail.data.totalAudience,
                  })
                : null}
            </DialogDescription>
          </DialogHeader>
          {detail.isLoading ? (
            <p className="text-sm text-muted-foreground">{t('actions.loading')}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('knowledge.settings.complianceView.employee')}</TableHead>
                  <TableHead>{t('knowledge.settings.complianceView.department')}</TableHead>
                  <TableHead>{t('knowledge.settings.complianceView.viewedAt')}</TableHead>
                  <TableHead>{t('knowledge.settings.complianceView.acknowledgedAt')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(detail.data?.users ?? []).map((user) => (
                  <TableRow key={user.clerkUserId}>
                    <TableCell>
                      <div className="font-medium">{user.name}</div>
                      {user.email ? <div className="text-xs text-muted-foreground">{user.email}</div> : null}
                    </TableCell>
                    <TableCell className="capitalize">{user.department ?? '—'}</TableCell>
                    <TableCell className="text-sm">{formatStamp(user.viewedAt)}</TableCell>
                    <TableCell>
                      {user.acknowledgedAt ? (
                        <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700">
                          {formatStamp(user.acknowledgedAt)}
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="border-pink-200 bg-pink-50 text-pink-700">
                          {t('knowledge.settings.complianceView.pending')}
                        </Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
