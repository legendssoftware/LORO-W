'use client';

import { DatePickerField } from '@/components/ui/date-picker-field';
import { TimePickerField } from '@/components/ui/time-picker-field';
import { cn } from '@/lib/utils';

function splitDateTimeLocal(value?: string | null): { date: string | null; time: string } {
  if (!value?.trim()) return { date: null, time: '' };
  const match = value.trim().match(/^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}))?/);
  if (!match) return { date: null, time: '' };
  return { date: match[1] ?? null, time: match[2] ?? '' };
}

export interface DateTimePickerFieldProps {
  /** Local datetime string in `YYYY-MM-DDTHH:mm` format (or empty string). */
  value?: string | null;
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
  popoverClassName?: string;
  id?: string;
  'aria-label'?: string;
}

export function DateTimePickerField({
  value,
  onChange,
  disabled,
  className,
  popoverClassName,
  id,
  'aria-label': ariaLabel,
}: DateTimePickerFieldProps) {
  const { date, time } = splitDateTimeLocal(value);

  function handleDateChange(nextDate: string | null) {
    if (!nextDate) {
      onChange('');
      return;
    }
    onChange(`${nextDate}T${time || '09:00'}`);
  }

  function handleTimeChange(nextTime: string) {
    if (!date) {
      if (!nextTime) {
        onChange('');
        return;
      }
      const today = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const isoDate = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
      onChange(`${isoDate}T${nextTime}`);
      return;
    }
    if (!nextTime) {
      onChange(`${date}T00:00`);
      return;
    }
    onChange(`${date}T${nextTime}`);
  }

  return (
    <div className={cn('grid grid-cols-1 gap-2 sm:grid-cols-[1fr_140px]', className)}>
      <DatePickerField
        id={id}
        value={date}
        onChange={handleDateChange}
        disabled={disabled}
        popoverClassName={popoverClassName}
        aria-label={ariaLabel}
      />
      <TimePickerField
        value={time}
        onChange={handleTimeChange}
        disabled={disabled}
        popoverClassName={popoverClassName}
        aria-label={ariaLabel}
      />
    </div>
  );
}
