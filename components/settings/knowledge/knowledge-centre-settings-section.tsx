'use client';

import { useMemo, useState } from 'react';
import { Archive, BookOpen, FilePlus2, Pencil, RotateCcw, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import {
  useArchiveKnowledgeDocumentMutation,
  useKnowledgeDepartments,
  useKnowledgeManageContext,
  useManageableKnowledgeDocuments,
} from '@/api/hooks/use-knowledge';
import type { KnowledgeDocument, KnowledgeDocumentKind, KnowledgeDocumentStatus } from '@/api/types/knowledge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getQueryErrorMessage } from '@/lib/api/query-error';
import { useFormatDate } from '@/lib/i18n/use-format-date';
import { KnowledgeCompliancePanel } from './knowledge-compliance-panel';
import { KnowledgeDepartmentsPanel } from './knowledge-departments-panel';
import { KnowledgeDocumentFormDialog } from './knowledge-document-form-dialog';

const PANEL_CLASS = 'rounded-xl border border-border bg-card shadow-sm';
const ALL = 'all';

function uniqueSorted(values: Array<string | null>): string[] {
  return [...new Set(values.filter((v): v is string => Boolean(v)))].sort((a, b) => a.localeCompare(b));
}

function StatusBadge({ status }: { status: KnowledgeDocumentStatus }) {
  const { t } = useTranslation('screens');
  switch (status) {
    case 'published':
      return <Badge className="bg-emerald-600 hover:bg-emerald-600">{t('knowledge.settings.status.published')}</Badge>;
    case 'draft':
      return <Badge variant="secondary">{t('knowledge.settings.status.draft')}</Badge>;
    case 'archived':
      return <Badge variant="outline">{t('knowledge.settings.status.archived')}</Badge>;
    default: {
      const exhaustive: never = status;
      return exhaustive;
    }
  }
}

type KnowledgeCentreSettingsSectionProps = {
  /** Rendered on the Knowledge Centre page, without the duplicate title card. */
  embedded?: boolean;
  /** Increment to open the new-document dialog once publishers are ready. */
  createSignal?: number;
};

/**
 * Upload, edit, archive and compliance tools for department publishers and admins.
 * Lives on the Knowledge Centre Manage tab.
 */
export function KnowledgeCentreSettingsSection({
  embedded = false,
  createSignal = 0,
}: KnowledgeCentreSettingsSectionProps) {
  const { t } = useTranslation('screens');
  const formatDate = useFormatDate();
  const context = useKnowledgeManageContext();
  const departments = useKnowledgeDepartments();
  const documents = useManageableKnowledgeDocuments({});
  const archive = useArchiveKnowledgeDocumentMutation();

  const [kindFilter, setKindFilter] = useState<KnowledgeDocumentKind | typeof ALL>(ALL);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<KnowledgeDocument | null>(null);
  const [dialogSession, setDialogSession] = useState(0);

  const allDepartments = useMemo(() => departments.data ?? [], [departments.data]);
  const manageableDepartments = useMemo(() => {
    const allowed = new Set(context.data?.manageableDepartmentUids ?? []);
    return allDepartments.filter((d) => allowed.has(d.uid) && d.isActive);
  }, [allDepartments, context.data?.manageableDepartmentUids]);

  const rows = useMemo(
    () => (documents.data ?? []).filter((d) => kindFilter === ALL || d.kind === kindFilter),
    [documents.data, kindFilter]
  );
  const companySuggestions = useMemo(() => uniqueSorted((documents.data ?? []).map((d) => d.company)), [documents.data]);
  const categorySuggestions = useMemo(() => uniqueSorted((documents.data ?? []).map((d) => d.category)), [documents.data]);

  const canManageAll = context.data?.canManageAll ?? false;
  const canPublish = manageableDepartments.length > 0;
  const [appliedCreateSignal, setAppliedCreateSignal] = useState(0);
  const publishersReady = !context.isLoading && !departments.isLoading && canPublish;
  if (embedded && createSignal > appliedCreateSignal && publishersReady) {
    setAppliedCreateSignal(createSignal);
    setEditing(null);
    setDialogSession((session) => session + 1);
    setDialogOpen(true);
  }

  function openDialog(document: KnowledgeDocument | null) {
    setEditing(document);
    setDialogSession((n) => n + 1);
    setDialogOpen(true);
  }

  function toggleArchive(document: KnowledgeDocument) {
    archive.mutate(
      { uid: document.uid, archived: document.status !== 'archived' },
      { onError: (error) => toast.error(getQueryErrorMessage(error)) }
    );
  }

  return (
    <div className={embedded ? undefined : PANEL_CLASS}>
      {embedded ? null : (
        <>
          <div className="px-6 pt-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-medium">
                  <BookOpen className="size-5" aria-hidden />
                  {t('knowledge.settings.title')}
                </h2>
                <p className="text-sm text-muted-foreground">{t('knowledge.settings.description')}</p>
              </div>
              {canPublish ? (
                <Button type="button" size="sm" onClick={() => openDialog(null)}>
                  <FilePlus2 className="mr-2 size-4" aria-hidden />
                  {t('knowledge.settings.newDocument')}
                </Button>
              ) : null}
            </div>
          </div>
          <Separator className="my-6" />
        </>
      )}

      <div className={embedded ? undefined : 'px-6 pb-6'}>
        {context.isLoading || departments.isLoading ? (
          <p className="text-sm text-muted-foreground">{t('actions.loading')}</p>
        ) : !canPublish ? (
          <p className="text-sm text-muted-foreground">{t('knowledge.settings.noManageAccess')}</p>
        ) : (
          <Tabs defaultValue="documents">
            <TabsList>
              <TabsTrigger value="documents">{t('knowledge.settings.sections.documents')}</TabsTrigger>
              <TabsTrigger value="compliance">{t('knowledge.settings.sections.compliance')}</TabsTrigger>
              <TabsTrigger value="departments">{t('knowledge.settings.sections.departments')}</TabsTrigger>
            </TabsList>

            <TabsContent value="documents" className="mt-4 space-y-4">
              <div className="flex flex-wrap gap-2" role="group" aria-label={t('knowledge.settings.fields.kind')}>
                {([ALL, 'policy', 'datasheet'] as const).map((value) => (
                  <Button
                    key={value}
                    type="button"
                    size="sm"
                    variant={kindFilter === value ? 'default' : 'outline'}
                    onClick={() => setKindFilter(value)}
                    aria-pressed={kindFilter === value}
                  >
                    {value === ALL ? t('knowledge.settings.allKinds') : t(`knowledge.settings.kind.${value}`)}
                  </Button>
                ))}
              </div>

              {documents.isLoading ? (
                <p className="text-sm text-muted-foreground">{t('actions.loading')}</p>
              ) : rows.length === 0 ? (
                <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-4 py-10 text-center">
                  <p className="text-sm text-muted-foreground">{t('knowledge.settings.noDocuments')}</p>
                  <Button type="button" size="sm" onClick={() => openDialog(null)}>
                    <FilePlus2 className="mr-2 size-4" aria-hidden />
                    {t('knowledge.settings.newDocument')}
                  </Button>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('knowledge.settings.fields.title')}</TableHead>
                      <TableHead>{t('knowledge.settings.fields.department')}</TableHead>
                      <TableHead>{t('knowledge.settings.fields.versionLabel')}</TableHead>
                      <TableHead>{t('knowledge.settings.fields.kind')}</TableHead>
                      <TableHead className="text-right" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((document) => (
                      <TableRow key={document.uid}>
                        <TableCell>
                          <div className="font-medium">{document.title}</div>
                          <div className="text-xs text-muted-foreground">
                            {document.kind === 'datasheet'
                              ? [document.company, document.category].filter(Boolean).join(' · ')
                              : document.code}
                          </div>
                        </TableCell>
                        <TableCell>{document.departmentName}</TableCell>
                        <TableCell>
                          {document.currentVersion ? (
                            <div>
                              <div>{document.currentVersion.versionLabel}</div>
                              <div className="text-xs text-muted-foreground">
                                {formatDate(new Date(document.currentVersion.publishedAt), 'dd MMM yyyy')}
                              </div>
                            </div>
                          ) : (
                            '—'
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col items-start gap-1">
                            <StatusBadge status={document.status} />
                            <span className="text-xs text-muted-foreground">{t(`knowledge.settings.kind.${document.kind}`)}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => openDialog(document)}
                              disabled={document.status === 'archived'}
                            >
                              {document.currentVersion ? (
                                <Upload className="mr-2 size-4" aria-hidden />
                              ) : (
                                <Pencil className="mr-2 size-4" aria-hidden />
                              )}
                              {document.currentVersion ? t('knowledge.settings.newVersion') : t('actions.edit')}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => toggleArchive(document)}
                              disabled={archive.isPending}
                              aria-label={
                                document.status === 'archived' ? t('knowledge.settings.restore') : t('knowledge.settings.archive')
                              }
                            >
                              {document.status === 'archived' ? (
                                <RotateCcw className="size-4" aria-hidden />
                              ) : (
                                <Archive className="size-4" aria-hidden />
                              )}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </TabsContent>

            <TabsContent value="compliance" className="mt-4">
              <KnowledgeCompliancePanel />
            </TabsContent>

            <TabsContent value="departments" className="mt-4">
              <KnowledgeDepartmentsPanel departments={allDepartments} canEdit={canManageAll} />
            </TabsContent>
          </Tabs>
        )}
      </div>

      <KnowledgeDocumentFormDialog
        key={dialogSession}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        document={editing}
        manageableDepartments={manageableDepartments}
        allDepartments={allDepartments}
        companySuggestions={companySuggestions}
        categorySuggestions={categorySuggestions}
      />
    </div>
  );
}
