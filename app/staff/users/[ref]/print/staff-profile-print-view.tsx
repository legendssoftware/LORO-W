'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Loader2Icon, Printer } from 'lucide-react';
import { getBranchDisplayLabel, useAllUsers, useBranches, useUser } from '@/api/hooks';
import { useEmployeePersonalDocs } from '@/api/hooks/use-personal-documents';
import type { UserResponse } from '@/api/endpoints/user';
import { Button } from '@/components/ui/button';
import { PrintSection, type PrintRow } from '@/components/print/print-section';
import { parseFormDateInput } from '@/lib/user-form/build-patch-body';
import { formatIsoToDisplay } from '@/lib/user-form/date-input';
import {
  JOB_INFORMATION_FIELDS,
  mapEmploymentFromApi,
  mapProfileFromApi,
  PERSONNEL_ADDITIONAL_GROUP,
  PERSONNEL_DETAILS_GROUPS,
  type PersonnelFieldSpec,
} from '@/lib/user-form/personnel-fields';
import {
  PERSONAL_DOCUMENT_SLOTS,
  personalDocumentSlotId,
  type PersonalDocumentSlotId,
} from '@/lib/user-form/personal-documents';

const SECTION_BASIC = 'basic';
const SECTION_IDENTITY_ACCESS = 'identity-access';
const SECTION_BRANCH = 'primary-branch';
const SECTION_DOCUMENTS = 'documents';
const SECTION_JOB = 'job';
const SECTION_CLIENTS = 'assigned-clients';
const SECTION_MANAGED_BRANCHES = 'managed-branches';
const SECTION_MANAGED_STAFF = 'managed-staff';

interface PrintableSection {
  id: string;
  title: string;
  rows: PrintRow[];
}

/** Formats a saved value for paper; `null` means nothing is saved for it. */
function formatFieldValue(spec: PersonnelFieldSpec, raw: unknown, yes: string, no: string): string | null {
  if (raw == null || raw === '') return null;
  if (typeof raw === 'boolean') return raw ? yes : no;
  if (spec.kind === 'date') return formatIsoToDisplay(String(raw)) || String(raw);
  if (spec.kind === 'select') {
    const text = String(raw);
    return spec.options?.find((option) => option.value === text)?.label ?? text;
  }
  return String(raw);
}

interface PrintLabels {
  notProvided: string;
  yes: string;
  no: string;
}

/** Every field is printed, so a blank one reads "Not provided" instead of disappearing. */
function fieldRows(
  specs: readonly PersonnelFieldSpec[],
  values: Record<string, unknown>,
  prefix: string,
  labels: PrintLabels,
): PrintRow[] {
  return specs.map((spec) => ({
    name: `${prefix}.${spec.name}`,
    label: spec.label,
    value: formatFieldValue(spec, values[spec.name], labels.yes, labels.no) ?? labels.notProvided,
  }));
}

/** Numbered rows for a list of names, or one "None" row when the list is empty. */
function listRows(prefix: string, itemLabel: string, items: string[], none: string): PrintRow[] {
  if (items.length === 0) return [{ name: `${prefix}.none`, label: itemLabel, value: none }];
  return items.map((value, index) => ({
    name: `${prefix}.${index}`,
    label: `${itemLabel} ${index + 1}`,
    value,
  }));
}

function humanize(value: string): string {
  return value
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function assignedClientNames(user: UserResponse): string[] {
  const loaded = Array.isArray(user.assignedClients) ? user.assignedClients : [];
  const names = loaded.flatMap((entry) => {
    if (!entry || typeof entry !== 'object') return [];
    const record = entry as { name?: unknown; uid?: unknown };
    const name = typeof record.name === 'string' ? record.name.trim() : '';
    if (name) return [name];
    return typeof record.uid === 'number' ? [`Client #${record.uid}`] : [];
  });
  if (names.length > 0) return names;
  return (user.assignedClientIds ?? []).map((id) => `Client #${id}`);
}

function toDisplayName(user: UserResponse): string {
  return `${user.name ?? ''} ${user.surname ?? ''}`.trim() || user.email;
}

export function StaffProfilePrintView({ userRef }: { userRef: string }) {
  const { t, i18n } = useTranslation('screens');
  const locale = i18n.resolvedLanguage ?? i18n.language ?? 'en';
  const userQuery = useUser(userRef, {
    includeDeleted: true,
    staleTime: 0,
    refetchOnMount: 'always',
  });
  const user = userQuery.data ?? null;
  const docsQuery = useEmployeePersonalDocs(user ? String(user.uid) : null);
  const branchesQuery = useBranches({ enabled: Boolean(userRef) });
  const staffQuery = useAllUsers({ enabled: Boolean(userRef) });

  const sections = useMemo<PrintableSection[]>(() => {
    if (!user) return [];
    const p = 'chrome.staff.settings.print';
    const labels: PrintLabels = {
      notProvided: t(`${p}.notProvided`),
      yes: t(`${p}.yes`, { defaultValue: 'Yes' }),
      no: t(`${p}.no`, { defaultValue: 'No' }),
    };
    const profile = mapProfileFromApi(user.userProfile ?? null, parseFormDateInput) as Record<string, unknown>;
    const employment = mapEmploymentFromApi(
      user.userEmployeementProfile ?? null,
      parseFormDateInput,
    ) as Record<string, unknown>;
    const label = (key: string, defaultValue: string) => t(`${p}.${key}`, { defaultValue });
    const textRow = (name: string, rowLabel: string, value: unknown): PrintRow => {
      const text = value == null ? '' : String(value).trim();
      return { name, label: rowLabel, value: text || labels.notProvided };
    };

    const basicRows: PrintRow[] = [
      ...(user.photoURL ? [{ name: 'photoURL', label: label('photo', 'Photo'), value: user.photoURL }] : []),
      textRow('name', label('firstName', 'First name'), user.name),
      textRow('surname', label('surname', 'Surname'), user.surname),
      textRow('email', t(`${p}.email`), user.email),
      textRow('phone', t(`${p}.phone`), user.phone),
      textRow('pbxExtension', label('pbxExtension', 'PBX extension'), user.pbxExtension),
      textRow('businesscardURL', label('businessCard', 'Business card URL'), user.businesscardURL),
    ];

    const identityAccessRows: PrintRow[] = [
      textRow('userref', t(`${p}.employeeRef`), user.userref),
      textRow('hrID', label('hrId', 'HR ID'), user.hrID),
      textRow('role', t(`${p}.role`), user.role),
      textRow('accessLevel', t(`${p}.accessLevel`), user.accessLevel),
      textRow('workforceType', t(`${p}.workforceType`), user.workforceType),
      textRow('status', t(`${p}.status`), user.status),
      textRow('departmentId', label('departmentId', 'Department ID'), user.departmentId),
      textRow(
        'approvableTypes',
        label('approvableTypes', 'Can approve'),
        (user.approvableTypes ?? []).map(humanize).join(', '),
      ),
      textRow(
        'canAccessPerformanceTracking',
        label('performanceTracking', 'Performance tracking access'),
        user.canAccessPerformanceTracking === true ? labels.yes : labels.no,
      ),
    ];

    const branchRows: PrintRow[] = [textRow('branch', t(`${p}.branch`), getBranchDisplayLabel(user.branch))];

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
      value: docsBySlot.get(slot.id) ?? labels.notProvided,
    }));

    const jobSpecs: PersonnelFieldSpec[] = [
      { name: 'branchref', label: label('branchRef', 'Branch ref'), kind: 'text' },
      { name: 'position', label: label('position', 'Position'), kind: 'text' },
      { name: 'department', label: label('department', 'Department'), kind: 'text' },
      { name: 'startDate', label: label('startDate', 'Start date'), kind: 'date' },
      { name: 'endDate', label: label('endDate', 'End date'), kind: 'date' },
      { name: 'isCurrentlyEmployed', label: label('currentlyEmployed', 'Currently employed'), kind: 'text' },
      { name: 'email', label: label('workEmail', 'Work email'), kind: 'text' },
      { name: 'contactNumber', label: label('contactNumber', 'Contact number'), kind: 'tel' },
      ...JOB_INFORMATION_FIELDS,
    ];

    const none = label('none', 'None');
    const branchNameByUid = new Map(
      (branchesQuery.data ?? []).map((branch) => [branch.uid, getBranchDisplayLabel(branch) || `Branch ${branch.uid}`]),
    );
    const staffNameByUid = new Map(
      (staffQuery.data ?? []).map((member) => [
        member.uid,
        `${member.name ?? ''} ${member.surname ?? ''}`.trim() || member.email,
      ]),
    );
    const managedBranchNames = (user.managedBranches ?? []).map(
      (uid) => branchNameByUid.get(uid) ?? `Branch #${uid}`,
    );
    const managedStaffNames = (user.managedStaff ?? []).map(
      (uid) => staffNameByUid.get(uid) ?? `User #${uid}`,
    );

    return [
      { id: SECTION_BASIC, title: t(`${p}.basic`), rows: basicRows },
      { id: SECTION_IDENTITY_ACCESS, title: label('identityAccess', 'Identity & access'), rows: identityAccessRows },
      { id: SECTION_BRANCH, title: label('primaryBranch', 'Primary branch'), rows: branchRows },
      ...[...PERSONNEL_DETAILS_GROUPS, PERSONNEL_ADDITIONAL_GROUP].map((group) => ({
        id: group.title,
        title: group.title,
        rows: fieldRows(group.fields, profile, 'profile', labels),
      })),
      { id: SECTION_DOCUMENTS, title: t(`${p}.documents`), rows: documentRows },
      { id: SECTION_JOB, title: t(`${p}.job`), rows: fieldRows(jobSpecs, employment, 'job', labels) },
      {
        id: SECTION_CLIENTS,
        title: label('assignedClients', 'Assigned clients'),
        rows: listRows('client', label('client', 'Client'), assignedClientNames(user), none),
      },
      {
        id: SECTION_MANAGED_BRANCHES,
        title: label('managedBranches', 'Managed branches'),
        rows: listRows('managedBranch', label('branchItem', 'Branch'), managedBranchNames, none),
      },
      {
        id: SECTION_MANAGED_STAFF,
        title: label('managedStaff', 'Managed staff'),
        rows: listRows('managedStaff', label('staffMember', 'Staff member'), managedStaffNames, none),
      },
    ];
  }, [user, docsQuery.data, branchesQuery.data, staffQuery.data, t]);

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
            {printable.map((section) => (
              <PrintSection key={section.id} title={section.title} rows={section.rows} />
            ))}
          </>
        )}
      </article>
    </div>
  );
}
