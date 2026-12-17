'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Loader2Icon, Printer } from 'lucide-react';
import { useUser } from '@/api/hooks/use-user';
import { useEmployeePersonalDocs } from '@/api/hooks/use-personal-documents';
import type { UserResponse } from '@/api/endpoints/user';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { PrintSection, type PrintRow } from '@/components/print/print-section';
import { parseFormDateInput } from '@/lib/user-form/build-patch-body';
import { formatIsoToDisplay } from '@/lib/user-form/date-input';
import {
  JOB_INFORMATION_FIELDS,
  mapEmploymentFromApi,
  mapProfileFromApi,
  PERSONNEL_DETAILS_GROUPS,
  type PersonnelFieldSpec,
} from '@/lib/user-form/personnel-fields';
import {
  PERSONAL_DOCUMENT_SLOTS,
  personalDocumentSlotId,
  type PersonalDocumentSlotId,
} from '@/lib/user-form/personal-documents';

const SECTION_BASIC = 'basic';
const SECTION_JOB = 'job';
const SECTION_DOCUMENTS = 'documents';
/** Left off the paper copy until someone opts in. */
const DEFAULT_OFF_SECTIONS: ReadonlySet<string> = new Set(['Banking', 'Tax']);

interface PrintableSection {
  id: string;
  title: string;
  rows: PrintRow[];
}

function formatFieldValue(spec: PersonnelFieldSpec, raw: unknown): string | null {
  if (raw == null || raw === '') return null;
  if (spec.kind === 'date') return formatIsoToDisplay(String(raw)) || String(raw);
  if (spec.kind === 'select') {
    const text = String(raw);
    return spec.options?.find((option) => option.value === text)?.label ?? text;
  }
  return String(raw);
}

/** Only filled fields are printed, so the summary stays short. */
function fieldRows(
  specs: readonly PersonnelFieldSpec[],
  values: Record<string, unknown>,
  prefix: string,
): PrintRow[] {
  return specs.flatMap((spec) => {
    const value = formatFieldValue(spec, values[spec.name]);
    return value ? [{ name: `${prefix}.${spec.name}`, label: spec.label, value }] : [];
  });
}

function toDisplayName(user: UserResponse): string {
  return `${user.name ?? ''} ${user.surname ?? ''}`.trim() || user.email;
}

export function StaffProfilePrintView({ userRef }: { userRef: string }) {
  const { t, i18n } = useTranslation('screens');
  const locale = i18n.resolvedLanguage ?? i18n.language ?? 'en';
  const userQuery = useUser(userRef, { includeDeleted: true, includeAssignedClients: false });
  const user = userQuery.data ?? null;
  const docsQuery = useEmployeePersonalDocs(user ? String(user.uid) : null);
  const [hidden, setHidden] = useState<ReadonlySet<string>>(DEFAULT_OFF_SECTIONS);

  const sections = useMemo<PrintableSection[]>(() => {
    if (!user) return [];
    const p = 'chrome.staff.settings.print';
    const profile = mapProfileFromApi(user.userProfile ?? null, parseFormDateInput) as Record<string, unknown>;
    const employment = mapEmploymentFromApi(
      user.userEmployeementProfile ?? null,
      parseFormDateInput,
    ) as Record<string, unknown>;

    const basicEntries: Array<[string, string, string | null | undefined]> = [
      ['photoURL', 'Photo', user.photoURL],
      ['name', t(`${p}.name`), toDisplayName(user)],
      ['email', t(`${p}.email`), user.email],
      ['phone', t(`${p}.phone`), user.phone],
      ['role', t(`${p}.role`), user.role],
      ['accessLevel', t(`${p}.accessLevel`), user.accessLevel],
      ['workforceType', t(`${p}.workforceType`), user.workforceType],
      ['status', t(`${p}.status`), user.status],
      ['userref', t(`${p}.employeeRef`), user.userref],
      ['branch', t(`${p}.branch`), user.branch?.name],
    ];
    const basicRows = basicEntries.flatMap(([name, label, value]) =>
      value ? [{ name, label, value: String(value) }] : [],
    );

    const docsBySlot = new Map<PersonalDocumentSlotId, string>();
    for (const doc of docsQuery.data ?? []) {
      const slotId = personalDocumentSlotId(doc);
      if (slotId && !docsBySlot.has(slotId)) {
        docsBySlot.set(slotId, doc.title?.trim() || t(`${p}.onFile`));
      }
    }
    const documentRows: PrintRow[] = PERSONAL_DOCUMENT_SLOTS.map((slot) => ({
      name: `doc.${slot.id}`,
      label: t(`chrome.staff.settings.personalDocuments.slots.${slot.id}`),
      value: docsBySlot.get(slot.id) ?? t(`${p}.notProvided`),
    }));

    return [
      { id: SECTION_BASIC, title: t(`${p}.basic`), rows: basicRows },
      ...PERSONNEL_DETAILS_GROUPS.map((group) => ({
        id: group.title,
        title: group.title,
        rows: fieldRows(group.fields, profile, 'profile'),
      })),
      {
        id: SECTION_JOB,
        title: t(`${p}.job`),
        rows: [
          ...fieldRows(
            [
              { name: 'position', label: 'Position', kind: 'text' },
              { name: 'department', label: 'Department', kind: 'text' },
              { name: 'startDate', label: 'Start date', kind: 'date' },
              { name: 'endDate', label: 'End date', kind: 'date' },
            ],
            employment,
            'job',
          ),
          ...fieldRows(JOB_INFORMATION_FIELDS, employment, 'job'),
        ],
      },
      { id: SECTION_DOCUMENTS, title: t(`${p}.documents`), rows: documentRows },
    ];
  }, [user, docsQuery.data, t]);

  function toggleSection(id: string, include: boolean) {
    setHidden((current) => {
      const next = new Set(current);
      if (include) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const printable = sections.filter((section) => section.rows.length > 0);
  const p = 'chrome.staff.settings.print';

  return (
    <div className="min-h-screen bg-white text-black">
      <div className="print:hidden sticky top-0 z-10 space-y-3 border-b bg-white px-6 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button type="button" variant="outline" size="sm" asChild>
            <Link href={`/staff/users/${userRef}/settings`}>{t(`${p}.back`)}</Link>
          </Button>
          <Button type="button" size="sm" onClick={() => window.print()} disabled={!user}>
            <Printer className="size-4" />
            {t(`${p}.print`)}
          </Button>
        </div>
        {printable.length > 0 ? (
          <fieldset>
            <legend className="text-xs font-medium text-neutral-600">{t(`${p}.includeSections`)}</legend>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
              {printable.map((section) => (
                <label key={section.id} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={!hidden.has(section.id)}
                    onCheckedChange={(checked) => toggleSection(section.id, checked === true)}
                  />
                  {section.title}
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}
      </div>
      <article className="mx-auto max-w-3xl px-6 py-8 print:max-w-none print:px-0">
        {userQuery.isLoading ? (
          <p className="flex items-center gap-2 text-sm">
            <Loader2Icon className="size-4 animate-spin" />
            {t(`${p}.loading`)}
          </p>
        ) : userQuery.isError || !user ? (
          <p>{t(`${p}.couldNotLoad`)}</p>
        ) : (
          <>
            <header>
              <p className="text-xs uppercase tracking-wide text-neutral-600">{t(`${p}.title`)}</p>
              <h1 className="mt-1 text-2xl font-semibold">{toDisplayName(user)}</h1>
              <p className="mt-1 text-xs text-neutral-600">
                {t(`${p}.printedOn`, { date: new Date().toLocaleString(locale) })}
              </p>
              <p className="mt-1 text-xs text-neutral-600">{t(`${p}.sensitive`)}</p>
              <p className="mt-2 text-sm text-neutral-700 print:hidden">{t(`${p}.hint`)}</p>
            </header>
            {printable
              .filter((section) => !hidden.has(section.id))
              .map((section) => (
                <PrintSection key={section.id} title={section.title} rows={section.rows} />
              ))}
          </>
        )}
      </article>
    </div>
  );
}
