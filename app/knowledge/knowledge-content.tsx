'use client';

import { useMemo, useState } from 'react';
import { BookOpen, Building2, ChevronRight, ClipboardCheck, FilePlus2, FileText, Search, Settings2, Tags } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSessionSync, useTokenReady } from '@/api/hooks';
import { useKnowledgeDepartments, useKnowledgeDocuments, useKnowledgeManageContext } from '@/api/hooks/use-knowledge';
import type { KnowledgeDocument, KnowledgeDocumentKind } from '@/api/types/knowledge';
import { FeatureDenied, FeatureShell } from '@/components/feature-page';
import { KnowledgeAckBadge } from '@/components/knowledge/knowledge-ack-badge';
import { KnowledgeDocumentDialog } from '@/components/knowledge/knowledge-document-dialog';
import { KnowledgeCentreSettingsSection } from '@/components/settings/knowledge/knowledge-centre-settings-section';
import { Button } from '@/components/ui/button';
import { Input, filterToolbarSearchInputClassName } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { canAccessKnowledge } from '@/lib/access';
import { useFormatDate } from '@/lib/i18n/use-format-date';
import { pageTabListClass, pageTabTriggerClass } from '@/lib/page-shell';
import { cn } from '@/lib/utils';
import {
  COMPACT_MOBILE_ICON_CLASS,
  CompactMobileLabel,
} from '@/lib/compact-mobile-action';

const ALL = 'all';

type KnowledgeView = KnowledgeDocumentKind | 'manage';

type AckFilter = typeof ALL | 'required' | 'acknowledged';

function toView(value: string): KnowledgeView {
  if (value === 'datasheet' || value === 'manage') return value;
  return 'policy';
}

function toAckFilter(value: string): AckFilter {
  return value === 'required' || value === 'acknowledged' ? value : ALL;
}

function uniqueSorted(values: Array<string | null>): string[] {
  return [...new Set(values.filter((v): v is string => Boolean(v)))].sort((a, b) => a.localeCompare(b));
}

export function KnowledgeContent() {
  const { t } = useTranslation('screens');
  const formatDate = useFormatDate();
  const { isTokenReady } = useTokenReady();
  const { isSyncing, backendUserData } = useSessionSync();
  const ready = isTokenReady && !isSyncing;
  const allowed = canAccessKnowledge(backendUserData?.accessLevel);

  const [view, setView] = useState<KnowledgeView>('policy');
  const [createSignal, setCreateSignal] = useState(0);
  const [search, setSearch] = useState('');
  const [departmentUid, setDepartmentUid] = useState<number | typeof ALL>(ALL);
  const [company, setCompany] = useState<string>(ALL);
  const [category, setCategory] = useState<string>(ALL);
  const [ackFilter, setAckFilter] = useState<AckFilter>(ALL);
  const [openUid, setOpenUid] = useState<number | null>(null);

  const documentsQuery = useKnowledgeDocuments({}, { enabled: ready && allowed });
  const departmentsQuery = useKnowledgeDepartments({ enabled: ready && allowed });
  const manageContext = useKnowledgeManageContext({ enabled: ready && allowed });
  const canManage =
    (manageContext.data?.canManageAll ?? false) || (manageContext.data?.manageableDepartmentUids.length ?? 0) > 0;
  const kind: KnowledgeDocumentKind = view === 'datasheet' ? 'datasheet' : 'policy';
  const isReader = view !== 'manage';

  function requestCreate() {
    setView('manage');
    setCreateSignal((n) => n + 1);
  }

  const all = useMemo(() => documentsQuery.data ?? [], [documentsQuery.data]);
  const ofKind = useMemo(() => all.filter((d) => d.kind === kind), [all, kind]);
  const pendingCount = all.filter((d) => d.ackStatus === 'required').length;

  const departmentChips = useMemo(() => {
    const used = new Set(all.filter((d) => d.kind === 'policy').map((d) => d.departmentUid));
    return (departmentsQuery.data ?? []).filter((d) => used.has(d.uid));
  }, [all, departmentsQuery.data]);
  const companies = useMemo(() => uniqueSorted(ofKind.map((d) => d.company)), [ofKind]);
  const categories = useMemo(
    () => uniqueSorted(ofKind.filter((d) => company === ALL || d.company === company).map((d) => d.category)),
    [company, ofKind]
  );

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return ofKind.filter((d) => {
      if (kind === 'policy' && departmentUid !== ALL && d.departmentUid !== departmentUid) return false;
      if (kind === 'policy' && ackFilter !== ALL && d.ackStatus !== ackFilter) return false;
      if (kind === 'datasheet' && company !== ALL && d.company !== company) return false;
      if (kind === 'datasheet' && category !== ALL && d.category !== category) return false;
      if (!needle) return true;
      return [d.title, d.code, d.category, d.company].some((v) => v?.toLowerCase().includes(needle));
    });
  }, [ackFilter, category, company, departmentUid, kind, ofKind, search]);

  if (ready && !allowed) return <FeatureDenied title={t('knowledge.title')} />;

  function renderRow(document: KnowledgeDocument) {
    const version = document.currentVersion;
    const isDatasheet = document.kind === 'datasheet';
    return (
      <li key={document.uid}>
        <button
          type="button"
          onClick={() => setOpenUid(document.uid)}
          className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-4 text-left shadow-sm transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
          aria-label={document.title}
        >
          <span
            className={cn(
              'flex size-10 shrink-0 items-center justify-center rounded-lg',
              isDatasheet ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950' : 'bg-violet-50 text-violet-600 dark:bg-violet-950'
            )}
          >
            <FileText className="size-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-foreground">{document.title}</span>
              <KnowledgeAckBadge status={document.ackStatus} />
            </span>
            <span className="mt-0.5 block text-xs text-muted-foreground">
              {[
                version?.versionLabel,
                version ? t('knowledge.updated', { date: formatDate(new Date(version.publishedAt), 'dd MMM yyyy') }) : null,
                isDatasheet ? [document.company, document.category].filter(Boolean).join(' · ') : document.departmentName,
              ]
                .filter(Boolean)
                .join('  |  ')}
            </span>
          </span>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        </button>
      </li>
    );
  }

  const filterNodes =
    kind === 'policy' ? (
      <>
        <Select
          value={String(departmentUid)}
          onValueChange={(value) => setDepartmentUid(value === ALL ? ALL : Number(value))}
        >
          <SelectTrigger className="w-[180px] gap-2" aria-label={t('knowledge.settings.fields.department')}>
            <Building2 className="size-4 text-muted-foreground" aria-hidden />
            <SelectValue placeholder={t('knowledge.settings.fields.department')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t('knowledge.allDepartmentsLong')}</SelectItem>
            {departmentChips.map((d) => (
              <SelectItem key={d.uid} value={String(d.uid)}>
                {d.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={ackFilter} onValueChange={(value) => setAckFilter(toAckFilter(value))}>
          <SelectTrigger className="w-[170px] gap-2" aria-label={t('knowledge.statusFilter')}>
            <ClipboardCheck className="size-4 text-muted-foreground" aria-hidden />
            <SelectValue placeholder={t('knowledge.statusFilter')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t('knowledge.allStatuses')}</SelectItem>
            <SelectItem value="required">{t('knowledge.ackStatus.required')}</SelectItem>
            <SelectItem value="acknowledged">{t('knowledge.ackStatus.acknowledged')}</SelectItem>
          </SelectContent>
        </Select>
      </>
    ) : (
      <>
        <Select
          value={company}
          onValueChange={(value) => {
            setCompany(value);
            setCategory(ALL);
          }}
        >
          <SelectTrigger className="w-[180px] gap-2" aria-label={t('knowledge.settings.fields.company')}>
            <Building2 className="size-4 text-muted-foreground" aria-hidden />
            <SelectValue placeholder={t('knowledge.settings.fields.company')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t('knowledge.allCompanies')}</SelectItem>
            {companies.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-[180px] gap-2" aria-label={t('knowledge.settings.fields.category')}>
            <Tags className="size-4 text-muted-foreground" aria-hidden />
            <SelectValue placeholder={t('knowledge.settings.fields.category')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t('knowledge.allCategories')}</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </>
    );

  return (
    <>
      <FeatureShell
        tourId="knowledge"
        title={t('knowledge.title')}
        description={t('knowledge.description')}
        tabs={
          <Tabs value={view} onValueChange={(value) => setView(toView(value))}>
            <TabsList className={pageTabListClass}>
              <TabsTrigger value="policy" className={pageTabTriggerClass} data-tour="knowledge-tab-policy">
                <ClipboardCheck className="size-4 shrink-0" aria-hidden />
                {t('knowledge.tabs.policies')}
              </TabsTrigger>
              <TabsTrigger value="datasheet" className={pageTabTriggerClass} data-tour="knowledge-tab-datasheet">
                <BookOpen className="size-4 shrink-0" aria-hidden />
                {t('knowledge.tabs.datasheets')}
              </TabsTrigger>
              {canManage ? (
                <TabsTrigger value="manage" className={pageTabTriggerClass}>
                  <Settings2 className="size-4 shrink-0" aria-hidden />
                  {t('knowledge.tabs.manage')}
                </TabsTrigger>
              ) : null}
            </TabsList>
          </Tabs>
        }
        filters={isReader ? filterNodes : undefined}
        search={
          isReader ? (
            <div className="relative w-56">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('knowledge.searchPlaceholder')}
                aria-label={t('knowledge.searchPlaceholder')}
                className={`${filterToolbarSearchInputClassName} pl-8`}
              />
            </div>
          ) : undefined
        }
        actions={
          view === 'manage' && canManage ? (
            <Button
              compactMobile
              type="button"
              size="sm"
              onClick={requestCreate}
              aria-label={t('knowledge.settings.newDocument')}
            >
              <FilePlus2 className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
              <CompactMobileLabel>{t('knowledge.settings.newDocument')}</CompactMobileLabel>
            </Button>
          ) : undefined
        }
        isLoading={!ready || (isReader && documentsQuery.isLoading)}
        isError={isReader && documentsQuery.isError}
        error={documentsQuery.error}
        onRetry={() => void documentsQuery.refetch()}
        isEmpty={false}
        emptyMessage=""
      >
        {view === 'manage' ? (
          <KnowledgeCentreSettingsSection embedded createSignal={createSignal} />
        ) : (
          <>
            {pendingCount > 0 ? (
              <div
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-pink-200 bg-pink-50 px-4 py-3 text-sm text-pink-800 dark:border-pink-900 dark:bg-pink-950 dark:text-pink-200"
                data-tour="knowledge-pending"
              >
                <span>{t('knowledge.pendingBanner', { count: pendingCount })}</span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setView('policy');
                    setAckFilter('required');
                  }}
                >
                  {t('knowledge.showPending')}
                </Button>
              </div>
            ) : null}

            {filtered.length === 0 ? (
              <div
                className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-4 py-10 text-center"
                data-tour="knowledge-list"
              >
                <p className="text-sm text-muted-foreground">
                  {ofKind.length === 0 ? t('knowledge.empty') : t('knowledge.emptyFiltered')}
                </p>
                {ofKind.length === 0 && canManage ? (
                  <Button
                    compactMobile
                    type="button"
                    size="sm"
                    onClick={requestCreate}
                    aria-label={t('knowledge.settings.newDocument')}
                  >
                    <FilePlus2 className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
                    <CompactMobileLabel>{t('knowledge.settings.newDocument')}</CompactMobileLabel>
                  </Button>
                ) : null}
              </div>
            ) : (
              <ul className="grid gap-3 lg:grid-cols-2" data-tour="knowledge-list">{filtered.map(renderRow)}</ul>
            )}
          </>
        )}
      </FeatureShell>

      <KnowledgeDocumentDialog documentUid={openUid} onOpenChange={(open) => !open && setOpenUid(null)} />
    </>
  );
}
