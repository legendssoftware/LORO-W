'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Loader2Icon, Printer } from 'lucide-react';
import { useApiClient } from '@/api/hooks/use-api-client';
import { getApprovalHistory, getApprovalSignatures } from '@/api/endpoints/approvals';
import { useApproval } from '@/api/hooks/use-approvals';
import { Button } from '@/components/ui/button';
import {
  approvalHistoryRows,
  approvalSignatureRows,
} from '@/app/approvals/approval-activity';
import {
  collectApprovalPayloadSections,
  collectIntakeFormSections,
  collectRecordFieldSections,
  formatApprovalTypeLabel,
  type IntakeFormRow,
} from '@/app/approvals/intake-form-fields';
import {
  formatApprovalAmount,
  resolveApprovalAmount,
} from '@/app/approvals/approval-display';

function personName(person?: { name?: string; surname?: string; email?: string }): string {
  const name = `${person?.name ?? ''} ${person?.surname ?? ''}`.trim();
  return name || person?.email || '—';
}

function formatPrintDateTime(value: string | undefined, locale: string): string {
  if (!value?.trim()) return '—';
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) return value;
  return new Date(parsed).toLocaleString(locale);
}

function isPhoto(row: IntakeFormRow): boolean {
  return (row.name === 'photoURL' || row.name.endsWith('.photoURL')) && /^https?:\/\//i.test(row.value);
}

function PrintValue({ row }: { row: IntakeFormRow }) {
  if (isPhoto(row)) {
    return (
      // Intake photos are stored on GCS; next/image remotePatterns do not allow that host.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={row.value} alt="" className="size-20 rounded object-cover" />
    );
  }
  if (/^https?:\/\//i.test(row.value)) {
    return (
      <a href={row.value} className="break-all underline">
        {row.value}
      </a>
    );
  }
  return row.value;
}

function PrintSection({
  title,
  rows,
}: {
  title: string;
  rows: IntakeFormRow[];
}) {
  if (rows.length === 0) return null;
  return (
    <section className="mt-6 break-inside-avoid">
      <h2 className="border-b border-black pb-1 text-sm font-semibold uppercase tracking-wide">{title}</h2>
      <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
        {rows.map((row) => (
          <div key={row.name}>
            <dt className="text-xs text-neutral-600">{row.label}</dt>
            <dd className="text-sm font-medium">
              <PrintValue row={row} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function ApprovalPrintView({ approvalId }: { approvalId: number | null }) {
  const { t, i18n } = useTranslation('screens');
  const client = useApiClient();
  const locale = i18n.resolvedLanguage ?? i18n.language ?? 'en';
  const detailQuery = useApproval(approvalId, { enabled: approvalId != null });
  const historyQuery = useQuery({
    queryKey: ['approvals', 'history', approvalId],
    queryFn: () => getApprovalHistory(client, approvalId as number),
    enabled: approvalId != null,
  });
  const signatureQuery = useQuery({
    queryKey: ['approvals', 'signatures', approvalId],
    queryFn: () => getApprovalSignatures(client, approvalId as number),
    enabled: approvalId != null,
  });

  const record = detailQuery.data;
  const intakeSections = useMemo(
    () => (record?.intakeForm ? collectIntakeFormSections(record.intakeForm) : []),
    [record?.intakeForm],
  );
  const sourceSections = useMemo(
    () =>
      record?.intakeForm
        ? []
        : collectRecordFieldSections({
            record: record?.sourceRecord,
            detailsTitle: t('approvals.sourceFallback'),
            t,
            locale,
          }),
    [locale, record?.intakeForm, record?.sourceRecord, t],
  );
  const payloadSections = useMemo(() => {
    const sourceKeys = record?.sourceRecord ? Object.keys(record.sourceRecord) : [];
    return collectApprovalPayloadSections({
      entityData: record?.entityData,
      metadata: record?.metadata,
      detailsTitle: t('approvals.detailsSection'),
      t,
      locale,
      skipKeys: [...sourceKeys, 'submittedIntake'],
    });
  }, [locale, record?.entityData, record?.metadata, record?.sourceRecord, t]);

  const requestRows: IntakeFormRow[] = record
    ? [
        { name: 'title', label: t('approvals.fieldTitle'), value: record.title },
        { name: 'type', label: t('approvals.type'), value: formatApprovalTypeLabel(record.type, t) },
        { name: 'status', label: t('actions.status', { defaultValue: 'Status' }), value: String(record.status ?? '') },
        { name: 'submittedBy', label: t('approvals.submittedBy'), value: personName(record.requester) },
        {
          name: 'submitted',
          label: t('approvals.submitted'),
          value: formatPrintDateTime(record.submittedAt ?? record.createdAt, locale),
        },
        ...(record.description
          ? [{
              name: 'description',
              label: t('approvals.fieldLabels.description', { defaultValue: 'Description' }),
              value: record.description,
            }]
          : []),
        ...(record.approver
          ? [{ name: 'approver', label: t('approvals.approver'), value: personName(record.approver) }]
          : []),
        ...(record.deadline
          ? [{
              name: 'deadline',
              label: t('approvals.deadline'),
              value: formatPrintDateTime(record.deadline, locale),
            }]
          : []),
        ...(formatApprovalAmount(resolveApprovalAmount(record), record.currency)
          ? [{
              name: 'amount',
              label: t('approvals.amount'),
              value: formatApprovalAmount(resolveApprovalAmount(record), record.currency) as string,
            }]
          : []),
      ]
    : [];

  const history = approvalHistoryRows(historyQuery.data).map((row) => ({
    name: row.id,
    label: row.title.replace(/_/g, ' '),
    value: [row.detail, row.when].filter(Boolean).join(' · ') || '—',
  }));
  const signatures = approvalSignatureRows(signatureQuery.data).map((row) => ({
    name: row.id,
    label: row.title.replace(/_/g, ' '),
    value: [row.detail, row.when].filter(Boolean).join(' · ') || '—',
  }));

  return (
    <div className="min-h-screen bg-white text-black">
      <div className="print:hidden sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b bg-white px-6 py-3">
        <Button type="button" variant="outline" size="sm" asChild>
          <Link href="/approvals">{t('approvals.backToApprovals')}</Link>
        </Button>
        <Button type="button" size="sm" onClick={() => window.print()} disabled={!record}>
          <Printer className="size-4" />
          {t('approvals.print')}
        </Button>
      </div>
      <article className="mx-auto max-w-3xl px-6 py-8 print:max-w-none print:px-0">
        {approvalId == null ? (
          <p>{t('approvals.couldNotLoad')}</p>
        ) : detailQuery.isLoading ? (
          <p className="flex items-center gap-2 text-sm">
            <Loader2Icon className="size-4 animate-spin" />
            {t('approvals.loadingFullDetails')}
          </p>
        ) : detailQuery.isError || !record ? (
          <p>{t('approvals.couldNotLoad')}</p>
        ) : (
          <>
            <header>
              <p className="text-xs uppercase tracking-wide text-neutral-600">{t('approvals.printPage')}</p>
              <h1 className="mt-1 text-2xl font-semibold">{record.title}</h1>
              <p className="mt-1 text-sm text-neutral-700">
                {record.approvalReference || `APR-${record.uid}`}
              </p>
              <p className="mt-1 text-xs text-neutral-600">
                {t('approvals.printedOn', { date: new Date().toLocaleString() })}
              </p>
              <p className="mt-2 text-sm text-neutral-700 print:hidden">{t('approvals.printHint')}</p>
            </header>
            <PrintSection title={t('approvals.request')} rows={requestRows} />
            {intakeSections.map((section) => (
              <PrintSection key={section.title} title={section.title} rows={section.rows} />
            ))}
            {sourceSections.map((section) => (
              <PrintSection key={section.title} title={section.title} rows={section.rows} />
            ))}
            {payloadSections.map((section) => (
              <PrintSection key={section.title} title={section.title} rows={section.rows} />
            ))}
            {record.intakeForm?.documents?.length ? (
              <PrintSection
                title={t('approvals.documents')}
                rows={record.intakeForm.documents.map((doc, index) => ({
                  name: `doc-${index}`,
                  label: doc.title,
                  value: doc.url,
                }))}
              />
            ) : null}
            <PrintSection title={t('approvals.history')} rows={history} />
            <PrintSection title={t('approvals.signatures')} rows={signatures} />
          </>
        )}
      </article>
    </div>
  );
}
