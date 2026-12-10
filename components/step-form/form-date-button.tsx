'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CalendarIcon } from '@/lib/icons';
import { reportsFilterPortalHighZ } from '@/components/filters/searchable-filter-comboboxes';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import {
  formatIsoToDisplay,
  parseFlexibleDate,
  toIsoDateString,
} from '@/lib/user-form/date-input';

/**
 * Single-date control matching the reports toolbar: an outline button with a
 * calendar icon and DD/MM/YYYY, opening a calendar popover above dialogs.
 */
export function FormDateButton({
  value,
  onChange,
  placeholder = 'DD/MM/YYYY',
  disabled,
  className,
  id,
  fromDate,
  toDate,
  'aria-label': ariaLabel,
}: {
  value?: string | null;
  onChange: (value: string | null) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
  /** Earliest selectable day, inclusive. */
  fromDate?: Date;
  /** Latest selectable day, inclusive. */
  toDate?: Date;
  'aria-label'?: string;
}) {
  const { t } = useTranslation('screens');
  const [open, setOpen] = useState(false);
  const selected = parseFlexibleDate(value ?? '') ?? undefined;
  const label = formatIsoToDisplay(value);
  const matchers = [
    ...(fromDate ? [{ before: fromDate }] : []),
    ...(toDate ? [{ after: toDate }] : []),
  ];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          aria-label={ariaLabel ?? t('common.openCalendar', { defaultValue: 'Open calendar' })}
          className={cn(
            'h-9 w-full justify-start gap-2 border-border bg-background px-3 font-normal text-foreground',
            !label && 'text-muted-foreground',
            className
          )}
        >
          <CalendarIcon className="size-4 shrink-0 opacity-70" aria-hidden />
          <span className="truncate">{label || placeholder}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className={cn('w-auto p-0', reportsFilterPortalHighZ)}
        align="start"
      >
        <Calendar
          mode="single"
          captionLayout="dropdown"
          selected={selected}
          defaultMonth={selected}
          disabled={matchers.length > 0 ? matchers : undefined}
          onSelect={(date) => {
            onChange(date ? toIsoDateString(date) : null);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
