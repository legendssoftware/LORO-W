'use client';

import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));

function normalizeTime(raw?: string | null): string {
  if (!raw?.trim()) return '';
  const match = raw.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return '';
  const hh = Number(match[1]);
  const mm = Number(match[2]);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return '';
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function maskTime(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

export interface TimePickerFieldProps {
  value?: string | null;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  popoverClassName?: string;
  id?: string;
  'aria-label'?: string;
}

export function TimePickerField({
  value,
  onChange,
  placeholder = 'HH:MM',
  disabled,
  className,
  popoverClassName,
  id,
  'aria-label': ariaLabel,
}: TimePickerFieldProps) {
  const { t } = useTranslation('screens');
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(() => normalizeTime(value));

  useEffect(() => {
    setText(normalizeTime(value));
  }, [value]);

  const normalized = normalizeTime(value);
  const [selectedHour, selectedMinute] = normalized ? normalized.split(':') : ['', ''];

  function commitText(raw: string) {
    const next = maskTime(raw);
    setText(next);
    if (!next.trim()) {
      onChange('');
      return;
    }
    const valid = normalizeTime(next);
    if (valid) onChange(valid);
  }

  function handleBlur() {
    if (!text.trim()) {
      onChange('');
      return;
    }
    const valid = normalizeTime(text);
    if (valid) {
      onChange(valid);
      setText(valid);
      return;
    }
    setText(normalizeTime(value));
  }

  function selectHour(hour: string) {
    const minute = selectedMinute || '00';
    onChange(`${hour}:${minute}`);
  }

  function selectMinute(minute: string) {
    const hour = selectedHour || '09';
    onChange(`${hour}:${minute}`);
    setOpen(false);
  }

  return (
    <div className={cn('flex gap-2', className)}>
      <Input
        id={id}
        value={text}
        onChange={(event) => commitText(event.target.value)}
        onBlur={handleBlur}
        placeholder={placeholder}
        disabled={disabled}
        inputMode="numeric"
        autoComplete="off"
        aria-label={ariaLabel ?? placeholder}
        className="flex-1 tabular-nums"
      />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={disabled}
            aria-label={ariaLabel ? `${ariaLabel} ${t('common.time', { defaultValue: 'time' })}` : t('common.selectTime', { defaultValue: 'Select time' })}
            className="size-9 shrink-0"
          >
            <Clock className="size-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className={cn('z-[10001] w-56 p-3', popoverClassName)} align="end">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <p className="mb-1.5 text-center text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                {t('common.hour', { defaultValue: 'Hour' })}
              </p>
              <div className="max-h-48 space-y-0.5 overflow-y-auto pr-1">
                {HOURS.map((hour) => (
                  <Button
                    key={hour}
                    type="button"
                    size="sm"
                    variant={selectedHour === hour ? 'default' : 'ghost'}
                    className="h-7 w-full justify-center tabular-nums"
                    onClick={() => selectHour(hour)}
                  >
                    {hour}
                  </Button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-center text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                {t('common.minute', { defaultValue: 'Min' })}
              </p>
              <div className="max-h-48 space-y-0.5 overflow-y-auto pr-1">
                {MINUTES.map((minute) => (
                  <Button
                    key={minute}
                    type="button"
                    size="sm"
                    variant={selectedMinute === minute ? 'default' : 'ghost'}
                    className="h-7 w-full justify-center tabular-nums"
                    onClick={() => selectMinute(minute)}
                  >
                    {minute}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
