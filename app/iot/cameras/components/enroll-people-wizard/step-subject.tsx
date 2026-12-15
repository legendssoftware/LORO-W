'use client';

import type { Control } from 'react-hook-form';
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
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Identify the subject for local CompreFace edge recognition.
      </p>
      <FormField
        control={control}
        name="subject"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Subject name</FormLabel>
            <FormControl>
              <Input {...field} placeholder="Jane Doe" autoComplete="name" />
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
            <FormLabel>Subject ID / Employee code (optional)</FormLabel>
            <FormControl>
              <Input
                {...field}
                value={field.value ?? ''}
                onChange={(e) => field.onChange(e.target.value || null)}
                placeholder="e.g. EMP-2024"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}
