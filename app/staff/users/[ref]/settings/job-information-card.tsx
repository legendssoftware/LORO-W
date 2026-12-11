'use client';

import type { Control } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { DatePickerField } from '@/components/ui/date-picker-field';
import { Checkbox } from '@/components/ui/checkbox';
import { JOB_INFORMATION_FIELDS } from '@/lib/user-form/personnel-fields';
import type { UserFormValues } from '@/lib/user-form';
import { savedFieldPlaceholder } from '@/lib/user-form/field-placeholder';
import { formatIsoToDisplay } from '@/lib/user-form/date-input';
import { PersonnelFieldGrid } from '@/components/personnel-field-grid';
import { CollapsibleFormSection } from '@/components/collapsible-form-section';

export function JobInformationCard({
  control,
  collapsible = true,
}: {
  control: Control<UserFormValues>;
  collapsible?: boolean;
}) {
  const { t } = useTranslation('screens');
  return (
    <CollapsibleFormSection
      title={t('chrome.staff.settings.sections.jobInformation')}
      description={t('chrome.staff.settings.sections.jobInformationDesc')}
      contentClassName="space-y-3 sm:space-y-4"
      collapsible={collapsible}
    >
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
          <FormField
            control={control}
            name="employmentProfile.branchref"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('chrome.staff.settings.branchRef')}</FormLabel>
                <FormControl>
                  <Input {...field} value={field.value ?? ''} onChange={(e) => field.onChange(e.target.value || null)} placeholder={savedFieldPlaceholder(field.value, 'e.g. BR001')} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={control}
            name="employmentProfile.position"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('chrome.staff.settings.position')}</FormLabel>
                <FormControl>
                  <Input {...field} value={field.value ?? ''} onChange={(e) => field.onChange(e.target.value || null)} placeholder={savedFieldPlaceholder(field.value, 'e.g. Sales Representative')} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={control}
            name="employmentProfile.department"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('chrome.staff.settings.department')}</FormLabel>
                <FormControl>
                  <Input {...field} value={field.value ?? ''} onChange={(e) => field.onChange(e.target.value || null)} placeholder={savedFieldPlaceholder(field.value, 'e.g. Sales')} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={control}
            name="employmentProfile.startDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('chrome.staff.settings.startDate')}</FormLabel>
                <FormControl>
                  <DatePickerField value={field.value} onChange={field.onChange} placeholder={savedFieldPlaceholder(formatIsoToDisplay(field.value) || field.value, 'DD/MM/YYYY')} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={control}
            name="employmentProfile.endDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('chrome.staff.settings.endDate')}</FormLabel>
                <FormControl>
                  <DatePickerField value={field.value} onChange={field.onChange} placeholder={savedFieldPlaceholder(formatIsoToDisplay(field.value) || field.value, 'DD/MM/YYYY')} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={control}
            name="employmentProfile.isCurrentlyEmployed"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center gap-2 space-y-0">
                <FormControl>
                  <Checkbox checked={field.value ?? false} onCheckedChange={field.onChange} />
                </FormControl>
                <FormLabel className="font-normal">{t('chrome.staff.settings.currentlyEmployed')}</FormLabel>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={control}
            name="employmentProfile.email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('chrome.staff.settings.workEmail')}</FormLabel>
                <FormControl>
                  <Input type="email" {...field} value={field.value ?? ''} onChange={(e) => field.onChange(e.target.value || null)} placeholder={savedFieldPlaceholder(field.value, 'work@company.com')} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={control}
            name="employmentProfile.contactNumber"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('chrome.staff.settings.contactNumber')}</FormLabel>
                <FormControl>
                  <Input {...field} value={field.value ?? ''} onChange={(e) => field.onChange(e.target.value || null)} placeholder={savedFieldPlaceholder(field.value, '+27 64 123 4567')} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <PersonnelFieldGrid control={control} prefix="employmentProfile" fields={JOB_INFORMATION_FIELDS} />
    </CollapsibleFormSection>
  );
}
