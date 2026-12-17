'use client';

import type { ComponentType } from 'react';
import type { Control, FieldPath, FieldValues } from 'react-hook-form';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  Car,
  Droplet,
  GraduationCap,
  Heart,
  HeartPulse,
  Landmark,
  Ruler,
  Shield,
  Shirt,
  User,
  Users,
  Briefcase,
  Cigarette,
  Globe,
  MapPin,
} from 'lucide-react';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { DatePickerField } from '@/components/ui/date-picker-field';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { PersonnelFieldSpec } from '@/lib/user-form/personnel-fields';
import { FORM_PLACEHOLDERS, formPlaceholder, type FormPlaceholderKey } from '@/lib/form-placeholders';
import { savedFieldPlaceholder } from '@/lib/user-form/field-placeholder';
import { formatIsoToDisplay } from '@/lib/user-form/date-input';
import { cn } from '@/lib/utils';

const EMPTY_SELECT_VALUE = '__empty__';

type SelectIconConfig = {
  Icon: ComponentType<{ className?: string }>;
  className: string;
};

const SELECT_ICON_CLASS = 'text-foreground';

/** Lucide icons for personnel select fields (black / foreground). */
export const PERSONNEL_SELECT_ICONS: Record<string, SelectIconConfig> = {
  gender: { Icon: User, className: SELECT_ICON_CLASS },
  maritalStatus: { Icon: Heart, className: SELECT_ICON_CLASS },
  ethnicity: { Icon: Users, className: SELECT_ICON_CLASS },
  shirtSize: { Icon: Shirt, className: SELECT_ICON_CLASS },
  overallSize: { Icon: Ruler, className: SELECT_ICON_CLASS },
  pantsSize: { Icon: Ruler, className: SELECT_ICON_CLASS },
  education: { Icon: GraduationCap, className: SELECT_ICON_CLASS },
  province: { Icon: MapPin, className: SELECT_ICON_CLASS },
  country: { Icon: Globe, className: SELECT_ICON_CLASS },
  ownTransport: { Icon: Car, className: SELECT_ICON_CLASS },
  smokingHabits: { Icon: Cigarette, className: SELECT_ICON_CLASS },
  bloodType: { Icon: Droplet, className: SELECT_ICON_CLASS },
  chronicDisease: { Icon: HeartPulse, className: SELECT_ICON_CLASS },
  allergies: { Icon: AlertTriangle, className: SELECT_ICON_CLASS },
  medicalAidName: { Icon: Shield, className: SELECT_ICON_CLASS },
  bankAccountType: { Icon: Landmark, className: SELECT_ICON_CLASS },
  employmentType: { Icon: Briefcase, className: SELECT_ICON_CLASS },
  numberDependents: { Icon: Users, className: SELECT_ICON_CLASS },
};

const FORM_PLACEHOLDER_BY_VALUE = new Map<string, FormPlaceholderKey>(
  (Object.entries(FORM_PLACEHOLDERS) as [FormPlaceholderKey, string][]).map(
    ([key, value]) => [value, key],
  ),
);

function resolvePersonnelPlaceholder(
  t: TFunction,
  raw: string | undefined,
): string {
  if (!raw) return '';
  const key = FORM_PLACEHOLDER_BY_VALUE.get(raw);
  if (key) return formPlaceholder(t, key);
  return raw;
}

function SelectFieldIcon({ icon }: { icon: SelectIconConfig }) {
  const Icon = icon.Icon;
  return <Icon className={cn('size-4 shrink-0', icon.className)} />;
}

export function PersonnelFieldGrid<T extends FieldValues>({
  control,
  prefix,
  fields,
  requiredFields,
  lockedFields,
}: {
  control: Control<T>;
  prefix: 'profile' | 'employmentProfile';
  fields: PersonnelFieldSpec[];
  /** Field names that must be filled. Staff forms omit this and stay optional. */
  requiredFields?: readonly string[];
  /** Field names already saved. Those inputs stay read-only. */
  lockedFields?: ReadonlySet<string>;
}) {
  const { t } = useTranslation('common');
  const required = new Set(requiredFields ?? []);

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {fields.map((spec) => {
        const name = `${prefix}.${spec.name}` as FieldPath<T>;
        const isRequired = required.has(spec.name);
        const isLocked = lockedFields?.has(spec.name) ?? false;
        const label = t(`personnel.labels.${spec.name}`, { defaultValue: spec.label });
        const visibleLabel = isRequired ? `${label} *` : label;
        return (
          <FormField
            key={name}
            control={control}
            name={name}
            render={({ field }) => (
              <FormItem>
                <FormLabel>{visibleLabel}</FormLabel>
                <PersonnelFieldControl
                  spec={spec}
                  field={field}
                  label={label}
                  required={isRequired}
                  locked={isLocked}
                />
                <FormMessage />
              </FormItem>
            )}
          />
        );
      })}
    </div>
  );
}

function PersonnelFieldControl({
  spec,
  field,
  label,
  required = false,
  locked = false,
}: {
  spec: PersonnelFieldSpec;
  field: {
    value: unknown;
    onChange: (value: unknown) => void;
  };
  label: string;
  required?: boolean;
  locked?: boolean;
}) {
  const { t } = useTranslation('common');
  const translatedPlaceholder = resolvePersonnelPlaceholder(t, spec.placeholder);
  const dateText =
    spec.kind === 'date' ? formatIsoToDisplay(field.value as string | null | undefined) : '';
  const placeholder = savedFieldPlaceholder(
    spec.kind === 'date' ? dateText || field.value : field.value,
    translatedPlaceholder,
  );
  switch (spec.kind) {
    case 'date':
      return (
        <FormControl>
          <DatePickerField
            value={(field.value as string | null | undefined) ?? undefined}
            onChange={(value) => field.onChange(value || null)}
            aria-label={label}
            placeholder={placeholder || t('personnel.datePlaceholder')}
            preset={spec.datePreset ?? 'default'}
            disabled={locked}
          />
        </FormControl>
      );
    case 'number':
      return (
        <FormControl>
          <Input
            type="number"
            min={0}
            step="1"
            readOnly={locked}
            className={locked ? 'bg-muted' : undefined}
            placeholder={placeholder || translatedPlaceholder}
            value={typeof field.value === 'number' ? field.value : ''}
            onChange={(event) => {
              if (locked) return;
              const raw = event.target.value;
              field.onChange(raw === '' ? null : Number(raw));
            }}
          />
        </FormControl>
      );
    case 'select': {
      const iconConfig = PERSONNEL_SELECT_ICONS[spec.name];
      const raw = spec.valueAsNumber
        ? typeof field.value === 'number'
          ? String(field.value)
          : ''
        : typeof field.value === 'string'
          ? field.value.trim()
          : '';
      const matched = (spec.options ?? []).find(
        (option) => option.value.toLowerCase() === raw.toLowerCase(),
      );
      const current = raw ? (matched?.value ?? raw) : EMPTY_SELECT_VALUE;
      const unmatched = Boolean(raw) && !matched;
      const selectValue = required && !raw ? undefined : current;
      return (
        <Select
          disabled={locked}
          onValueChange={(value) => {
            if (locked) return;
            if (value === EMPTY_SELECT_VALUE) {
              field.onChange(null);
              return;
            }
            field.onChange(spec.valueAsNumber ? Number(value) : value);
          }}
          value={selectValue}
        >
          <FormControl>
            <SelectTrigger className="w-full">
              <SelectValue
                placeholder={
                  placeholder ||
                  translatedPlaceholder ||
                  t('personnel.selectLabel', { label: label.toLowerCase() })
                }
              />
            </SelectTrigger>
          </FormControl>
          <SelectContent>
            {required ? null : (
              <SelectItem value={EMPTY_SELECT_VALUE}>
                {iconConfig ? <SelectFieldIcon icon={iconConfig} /> : null}
                {t('personnel.notSpecified')}
              </SelectItem>
            )}
            {unmatched ? (
              <SelectItem value={current}>{current}</SelectItem>
            ) : null}
            {(spec.options ?? []).map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {iconConfig ? <SelectFieldIcon icon={iconConfig} /> : null}
                {t(`personnel.options.${option.value}`, { defaultValue: option.label })}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    }
    case 'tel':
    case 'text':
      return (
        <FormControl>
          <Input
            type={spec.kind === 'tel' ? 'tel' : 'text'}
            readOnly={locked}
            className={locked ? 'bg-muted' : undefined}
            placeholder={placeholder || translatedPlaceholder}
            value={(field.value as string | number | null | undefined) ?? ''}
            onChange={(event) => {
              if (locked) return;
              field.onChange(event.target.value || null);
            }}
          />
        </FormControl>
      );
    default: {
      const _exhaustive: never = spec.kind;
      return _exhaustive;
    }
  }
}
