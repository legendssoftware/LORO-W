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
import type { EnrollPeopleWizardValues } from '@/lib/view-enrollment/schemas';

export function StepSubject({
  control,
}: {
  control: Control<EnrollPeopleWizardValues>;
}) {
  const { t } = useTranslation('screens');
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {t('pages.cameras.enroll.subject.intro')}
      </p>
      <FormField
        control={control}
        name="subject"
        render={({ field }) => (
          <FormItem>
            <FormLabel>{t('pages.cameras.enroll.subject.nameLabel')}</FormLabel>
            <FormControl>
              <Input {...field} placeholder={t('pages.cameras.enroll.subject.namePlaceholder')} autoComplete="name" />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="employeeCode"
        render={({ field }) => (
          <FormItem>
            <FormLabel>{t('pages.cameras.enroll.subject.codeLabel')}</FormLabel>
            <FormControl>
              <Input
                {...field}
                value={field.value ?? ''}
                onChange={(e) => field.onChange(e.target.value || null)}
                placeholder={t('pages.cameras.enroll.subject.codePlaceholder')}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}
