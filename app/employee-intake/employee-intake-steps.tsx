'use client';

import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import type { UseFormReturn } from 'react-hook-form';
import {
  INTAKE_MAX_FILE_BYTES,
  INTAKE_REQUIRED_BANKING_FIELDS,
  INTAKE_REQUIRED_EDUCATION_FIELDS,
  INTAKE_REQUIRED_EMERGENCY_FIELDS,
  INTAKE_REQUIRED_IDENTITY_FIELDS,
  type EmployeeIntakeFormValues,
  type IntakeDocumentValues,
} from '@/lib/user-form/employee-intake-schema';
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { formPlaceholder } from '@/lib/form-placeholders';
import { Checkbox } from '@/components/ui/checkbox';
import { DatePickerField } from '@/components/ui/date-picker-field';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { ChevronDownIcon, XIcon } from '@/lib/icons';
import { FileDropZone } from '@/components/file-drop-zone';
import {
  COUNTRY_OPTIONS,
  GENDER_OPTIONS,
  PERSONNEL_ADDRESS_OPTIONAL_FIELDS,
  PERSONNEL_BANKING_FIELDS,
  PERSONNEL_DEPENDANT_FIELDS,
  PERSONNEL_DETAILS_GROUPS,
  PERSONNEL_EDUCATION_FIELDS,
  PERSONNEL_EMERGENCY_FIELDS,
  PERSONNEL_HEALTH_FIELDS,
  PERSONNEL_IDENTITY_FIELDS,
  PERSONNEL_INSURANCE_FIELDS,
  PERSONNEL_SIZE_FIELDS,
  PERSONNEL_TAX_FIELDS,
  type PersonnelFieldSpec,
} from '@/lib/user-form/personnel-fields';
import { PersonnelFieldGrid, PERSONNEL_SELECT_ICONS } from '@/components/personnel-field-grid';
import { ageFromIsoDate, formatIsoToDisplay } from '@/lib/user-form/date-input';
import { cn } from '@/lib/utils';

const INTAKE_DOCUMENT_ACCEPT = '.jpg,.jpeg,.png,.gif,.pdf,.doc,.docx,.xls,.xlsx,.txt';

type ReviewRow = { label: string; value: string };

const GROUP_TITLE_KEYS: Record<string, string> = {
  Identity: 'identity',
  Sizes: 'sizes',
  'Education and languages': 'educationAndLanguages',
  Address: 'address',
  Medical: 'medical',
  'Emergency contacts': 'emergencyContacts',
  Dependants: 'dependants',
  Banking: 'banking',
  Tax: 'tax',
  Insurance: 'insurance',
};

function formatReviewValue(
  spec: Pick<PersonnelFieldSpec, 'name' | 'kind' | 'options'>,
  value: unknown,
  tCommon: TFunction,
): string | null {
  if (value == null) return null;
  if (typeof value === 'boolean') {
    return value ? tCommon('personnel.options.Yes') : tCommon('personnel.options.No');
  }
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  const text = String(value).trim();
  if (!text) return null;
  if (spec.kind === 'date') return formatIsoToDisplay(text) || text;
  const matched = spec.options?.find((option) => option.value === text);
  if (matched) {
    return tCommon(`personnel.options.${matched.value}`, { defaultValue: matched.label });
  }
  return text;
}

function collectReviewSections(
  values: EmployeeIntakeFormValues,
  t: TFunction,
  tCommon: TFunction,
): { title: string; rows: ReviewRow[] }[] {
  const accountRows: ReviewRow[] = [
    { label: t('pages.intake.name'), value: `${values.name} ${values.surname}`.trim() },
    { label: t('pages.intake.email'), value: values.email },
    { label: t('pages.intake.phone'), value: values.phone },
  ].filter((row) => row.value);

  const sections: { title: string; rows: ReviewRow[] }[] = [];
  if (accountRows.length) sections.push({ title: t('pages.intake.accountSection'), rows: accountRows });

  for (const group of PERSONNEL_DETAILS_GROUPS) {
    const rows: ReviewRow[] = [];
    for (const field of group.fields) {
      const formatted = formatReviewValue(
        field,
        values.profile[field.name as keyof typeof values.profile],
        tCommon,
      );
      if (!formatted) continue;
      rows.push({
        label: tCommon(`personnel.labels.${field.name}`, { defaultValue: field.label }),
        value: formatted,
      });
    }
    if (group.title === 'Identity') {
      const age = values.profile.currentAge ?? ageFromIsoDate(values.profile.dateOfBirth);
      if (age != null) {
        const dobLabel = tCommon('personnel.labels.dateOfBirth', { defaultValue: 'Date of birth' });
        const dobIndex = rows.findIndex((row) => row.label === dobLabel);
        rows.splice(dobIndex === -1 ? rows.length : dobIndex + 1, 0, {
          label: t('pages.intake.age'),
          value: String(age),
        });
      }
    }
    if (rows.length) {
      const groupKey = GROUP_TITLE_KEYS[group.title];
      sections.push({
        title: groupKey
          ? t(`chrome.staff.settings.personnelGroups.${groupKey}`, { defaultValue: group.title })
          : group.title,
        rows,
      });
    }
  }

  const employmentSpecs: { name: string; labelKey: string; kind: PersonnelFieldSpec['kind'] }[] = [
    { name: 'contactNumber', labelKey: 'workContactShort', kind: 'tel' },
    { name: 'position', labelKey: 'position', kind: 'text' },
    { name: 'department', labelKey: 'department', kind: 'text' },
    { name: 'email', labelKey: 'workEmail', kind: 'text' },
    { name: 'startDate', labelKey: 'startDate', kind: 'date' },
    { name: 'endDate', labelKey: 'endDate', kind: 'date' },
  ];
  const employmentRows: ReviewRow[] = [];
  for (const spec of employmentSpecs) {
    const formatted = formatReviewValue(
      { name: spec.name, kind: spec.kind },
      values.employmentProfile[spec.name as keyof typeof values.employmentProfile],
      tCommon,
    );
    if (!formatted) continue;
    employmentRows.push({ label: t(`pages.intake.${spec.labelKey}`), value: formatted });
  }
  if (employmentRows.length) {
    sections.push({ title: t('pages.intake.employmentSection'), rows: employmentRows });
  }

  return sections;
}

const EMPTY_LOCKED_FIELDS: ReadonlySet<string> = new Set();

function namesLockedUnder(lockedFields: ReadonlySet<string>, prefix: string): Set<string> {
  const names = new Set<string>();
  const head = `${prefix}.`;
  for (const path of lockedFields) {
    if (path.startsWith(head)) names.add(path.slice(head.length));
  }
  return names;
}

export function EmployeeIntakeSteps({
  step,
  form,
  values,
  documents,
  uploadingCount,
  onDocumentSelect,
  onDocumentFiles,
  onRemoveDocument,
  lockedFields = EMPTY_LOCKED_FIELDS,
}: {
  step: number;
  form: UseFormReturn<EmployeeIntakeFormValues>;
  values: EmployeeIntakeFormValues;
  documents: IntakeDocumentValues[];
  uploadingCount: number;
  onDocumentSelect: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onDocumentFiles: (files: File[]) => void;
  onRemoveDocument: (index: number) => void;
  /** Saved paths such as `profile.city`. Those inputs cannot be changed. */
  lockedFields?: ReadonlySet<string>;
}) {
  const { t } = useTranslation('screens');
  const { t: tCommon } = useTranslation('common');
  const reviewSections = collectReviewSections(values, t, tCommon);
  const GenderIcon = PERSONNEL_SELECT_ICONS.gender.Icon;
  const CountryIcon = PERSONNEL_SELECT_ICONS.country.Icon;
  const genderLabel = tCommon('personnel.labels.gender', { defaultValue: 'Gender' });
  const dobLabel = tCommon('personnel.labels.dateOfBirth', { defaultValue: 'Date of birth' });
  const countryLabel = tCommon('personnel.labels.country', { defaultValue: 'Country' });
  const passportNo = form.watch('profile.passportNo');
  const profileLocked = namesLockedUnder(lockedFields, 'profile');
  const employmentLocked = namesLockedUnder(lockedFields, 'employmentProfile');
  const lockInput = (path: string) => lockedFields.has(path);
  const identityRequiredFields = passportNo?.trim()
    ? [...INTAKE_REQUIRED_IDENTITY_FIELDS, 'visaExpiryDate']
    : [...INTAKE_REQUIRED_IDENTITY_FIELDS];

  if (step === 1) {
    return (
      <div className="space-y-4 rounded-lg border bg-card p-4 sm:p-6">
        <p className="text-sm text-muted-foreground">{t('pages.intake.personalIntro')}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="profile.gender"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{genderLabel} *</FormLabel>
                <Select
                  disabled={lockInput('profile.gender')}
                  onValueChange={field.onChange}
                  value={field.value || undefined}
                >
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder={t('pages.intake.selectGender')} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {GENDER_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        <GenderIcon
                          className={cn('size-4 shrink-0', PERSONNEL_SELECT_ICONS.gender.className)}
                        />
                        {tCommon(`personnel.options.${option.value}`, { defaultValue: option.label })}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="profile.dateOfBirth"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{dobLabel} *</FormLabel>
                <FormControl>
                  <DatePickerField
                    value={field.value}
                    disabled={lockInput('profile.dateOfBirth')}
                    onChange={(iso) => {
                      if (lockInput('profile.dateOfBirth')) return;
                      field.onChange(iso);
                      if (!lockInput('profile.currentAge')) {
                        form.setValue(
                          'profile.currentAge',
                          iso ? ageFromIsoDate(iso) : null,
                          { shouldDirty: true },
                        );
                      }
                    }}
                    aria-label={dobLabel}
                    preset="birthdate"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="profile.country"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{countryLabel} *</FormLabel>
              <Select
                disabled={lockInput('profile.country')}
                onValueChange={field.onChange}
                value={field.value || undefined}
              >
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={t('pages.intake.selectCountry')} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {COUNTRY_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      <CountryIcon
                        className={cn('size-4 shrink-0', PERSONNEL_SELECT_ICONS.country.className)}
                      />
                      {tCommon(`personnel.options.${option.value}`, { defaultValue: option.label })}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormDescription>{t('pages.intake.countryHint')}</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <p className="text-sm text-muted-foreground">{t('pages.intake.identityRequired')}</p>
        <PersonnelFieldGrid
          control={form.control}
          prefix="profile"
          fields={PERSONNEL_IDENTITY_FIELDS}
          requiredFields={identityRequiredFields}
          lockedFields={profileLocked}
        />
        <PersonnelFieldGrid
          control={form.control}
          prefix="profile"
          fields={PERSONNEL_SIZE_FIELDS}
          lockedFields={profileLocked}
        />
        <PersonnelFieldGrid
          control={form.control}
          prefix="profile"
          fields={PERSONNEL_EDUCATION_FIELDS}
          requiredFields={INTAKE_REQUIRED_EDUCATION_FIELDS}
          lockedFields={profileLocked}
        />
      </div>
    );
  }

  if (step === 2) {
    return (
      <div className="space-y-4 rounded-lg border bg-card p-4 sm:p-6">
        <p className="text-sm text-muted-foreground">{t('pages.intake.addressIntro')}</p>
        <FormField
          control={form.control}
          name="profile.address"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('pages.intake.streetAddress')} *</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  readOnly={lockInput('profile.address')}
                  className={lockInput('profile.address') ? 'bg-muted' : undefined}
                  autoComplete="street-address"
                  placeholder={formPlaceholder(tCommon, 'street')}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="profile.city"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('pages.intake.city')} *</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    readOnly={lockInput('profile.city')}
                    className={lockInput('profile.city') ? 'bg-muted' : undefined}
                    autoComplete="address-level2"
                    placeholder={formPlaceholder(tCommon, 'city')}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <PersonnelFieldGrid
          control={form.control}
          prefix="profile"
          fields={PERSONNEL_ADDRESS_OPTIONAL_FIELDS}
          lockedFields={profileLocked}
        />
      </div>
    );
  }

  if (step === 3) {
    return (
      <div className="space-y-4 rounded-lg border bg-card p-4 sm:p-6">
        <p className="text-sm text-muted-foreground">{t('pages.intake.healthIntro')}</p>
        <PersonnelFieldGrid
          control={form.control}
          prefix="profile"
          fields={PERSONNEL_HEALTH_FIELDS}
          lockedFields={profileLocked}
        />
      </div>
    );
  }

  if (step === 4) {
    return (
      <div className="space-y-6 rounded-lg border bg-card p-4 sm:p-6">
        <p className="text-sm text-muted-foreground">{t('pages.intake.contactsIntro')}</p>
        <section className="space-y-3">
          <h2 className="text-sm font-medium">
            {t('chrome.staff.settings.personnelGroups.emergencyContacts')}
          </h2>
          <PersonnelFieldGrid
            control={form.control}
            prefix="profile"
            fields={PERSONNEL_EMERGENCY_FIELDS}
            requiredFields={INTAKE_REQUIRED_EMERGENCY_FIELDS}
            lockedFields={profileLocked}
          />
        </section>
        <section className="space-y-3">
          <h2 className="text-sm font-medium">
            {t('chrome.staff.settings.personnelGroups.dependants')}
          </h2>
          <PersonnelFieldGrid
            control={form.control}
            prefix="profile"
            fields={PERSONNEL_DEPENDANT_FIELDS}
            lockedFields={profileLocked}
          />
        </section>
        <section className="space-y-3">
          <h2 className="text-sm font-medium">
            {t('chrome.staff.settings.personnelGroups.banking')}
          </h2>
          <PersonnelFieldGrid
            control={form.control}
            prefix="profile"
            fields={PERSONNEL_BANKING_FIELDS}
            requiredFields={INTAKE_REQUIRED_BANKING_FIELDS}
            lockedFields={profileLocked}
          />
        </section>
        <section className="space-y-3">
          <h2 className="text-sm font-medium">
            {t('chrome.staff.settings.personnelGroups.tax')}
          </h2>
          <PersonnelFieldGrid
            control={form.control}
            prefix="profile"
            fields={PERSONNEL_TAX_FIELDS}
            lockedFields={profileLocked}
          />
        </section>
        <section className="space-y-3">
          <h2 className="text-sm font-medium">
            {t('chrome.staff.settings.personnelGroups.insurance')}
          </h2>
          <PersonnelFieldGrid
            control={form.control}
            prefix="profile"
            fields={PERSONNEL_INSURANCE_FIELDS}
            lockedFields={profileLocked}
          />
        </section>
      </div>
    );
  }

  if (step === 5) {
    return (
      <div className="space-y-4 rounded-lg border bg-card p-4 sm:p-6">
        <p className="text-sm text-muted-foreground">{t('pages.intake.employmentIntro')}</p>
        <FormField
          control={form.control}
          name="employmentProfile.contactNumber"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('pages.intake.workContact')} *</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  type="tel"
                  readOnly={lockInput('employmentProfile.contactNumber')}
                  className={lockInput('employmentProfile.contactNumber') ? 'bg-muted' : undefined}
                  placeholder={formPlaceholder(tCommon, 'phone')}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FileDropZone
          multiple
          accept={INTAKE_DOCUMENT_ACCEPT}
          maxBytes={INTAKE_MAX_FILE_BYTES}
          disabled={uploadingCount > 0}
          onFiles={onDocumentFiles}
          className="space-y-3 rounded-md border p-4"
        >
          <div>
            <p className="text-sm font-medium" id="intake-docs-label">
              {t('pages.intake.hrDocuments')}
            </p>
            <p className="mt-1 text-xs text-muted-foreground" id="intake-docs-hint">
              {t('pages.intake.hrDocumentsHint')}
            </p>
          </div>
          <Input
            type="file"
            multiple
            accept={INTAKE_DOCUMENT_ACCEPT}
            onChange={onDocumentSelect}
            disabled={uploadingCount > 0}
            aria-labelledby="intake-docs-label"
            aria-describedby="intake-docs-hint"
          />
          {uploadingCount > 0 && (
            <p className="text-xs text-muted-foreground" aria-live="polite">
              {t('pages.intake.uploading')}
            </p>
          )}
          {documents.length > 0 && (
            <ul className="space-y-2">
              {documents.map((doc, index) => (
                <li
                  key={`${doc.url}-${index}`}
                  className="flex items-center justify-between gap-2 rounded-md border bg-muted/30 px-3 py-2 text-sm"
                >
                  <span className="truncate">{doc.title}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-8 shrink-0"
                    onClick={() => onRemoveDocument(index)}
                    aria-label={t('pages.intake.removeDocument', { title: doc.title })}
                  >
                    <XIcon className="size-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </FileDropZone>

        <Collapsible defaultOpen>
          <CollapsibleTrigger className="flex w-full items-center justify-between rounded-md border px-3 py-2 text-sm font-medium">
            {t('pages.intake.additionalEmployment')}
            <ChevronDownIcon className="size-4" />
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-3 grid gap-3 sm:grid-cols-2">
            {(
              [
                ['employmentProfile.position', 'position', formPlaceholder(tCommon, 'position')],
                ['employmentProfile.department', 'department', formPlaceholder(tCommon, 'department')],
                ['employmentProfile.email', 'workEmail', formPlaceholder(tCommon, 'workEmail')],
              ] as const
            ).map(([name, labelKey, placeholder]) => (
              <FormField
                key={name}
                control={form.control}
                name={name}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t(`pages.intake.${labelKey}`)}</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        readOnly={employmentLocked.has(name.split('.')[1] ?? '')}
                        className={employmentLocked.has(name.split('.')[1] ?? '') ? 'bg-muted' : undefined}
                        value={(field.value as string | null) ?? ''}
                        onChange={(e) => {
                          if (employmentLocked.has(name.split('.')[1] ?? '')) return;
                          field.onChange(e.target.value || null);
                        }}
                        placeholder={placeholder}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ))}
            <FormField
              control={form.control}
              name="employmentProfile.startDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('pages.intake.startDate')}</FormLabel>
                  <FormControl>
                    <DatePickerField
                      value={field.value ?? undefined}
                      disabled={lockInput('employmentProfile.startDate')}
                      onChange={(v) => field.onChange(v || null)}
                      aria-label={t('pages.intake.employmentStartDate')}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="employmentProfile.endDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('pages.intake.endDate')}</FormLabel>
                  <FormControl>
                    <DatePickerField
                      value={field.value ?? undefined}
                      disabled={lockInput('employmentProfile.endDate')}
                      onChange={(v) => field.onChange(v || null)}
                      aria-label={t('pages.intake.employmentEndDate')}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CollapsibleContent>
        </Collapsible>
      </div>
    );
  }

  if (step === 6) {
    return (
      <div className="space-y-4 rounded-lg border bg-card p-4 sm:p-6 text-sm">
        <p className="font-medium">{t('pages.intake.reviewTitle')}</p>
        {reviewSections.map((section) => (
          <section key={section.title} className="space-y-2">
            <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {section.title}
            </h2>
            <dl className="grid gap-2 sm:grid-cols-2">
              {section.rows.map((row) => (
                <div key={`${section.title}-${row.label}`}>
                  <dt className="text-muted-foreground">{row.label}</dt>
                  <dd>{row.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
        <FormField
          control={form.control}
          name="consentToProcess"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start gap-3 space-y-0 rounded-md border p-3">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={(checked) => field.onChange(checked === true)}
                />
              </FormControl>
              <div className="space-y-1 leading-none">
                <FormLabel>{t('pages.intake.consent')}</FormLabel>
                <FormMessage />
              </div>
            </FormItem>
          )}
        />
        {documents.length > 0 && (
          <div>
            <p className="text-muted-foreground">{t('pages.intake.hrDocumentsShort')}</p>
            <ul className="mt-1 list-inside list-disc">
              {documents.map((doc) => (
                <li key={doc.url}>{doc.title}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  return null;
}
