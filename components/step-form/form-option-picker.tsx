'use client';

import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  SearchableOptionListPicker,
  type SearchableOptionRow,
} from '@/components/filters/searchable-filter-comboboxes';
import { cn } from '@/lib/utils';

export type FormOption = SearchableOptionRow;

/** Leading icon used on a form dropdown row, matching the staff filter pickers. */
export function formOptionIcon(Icon: LucideIcon): ReactNode {
  return <Icon className="size-4 shrink-0" aria-hidden />;
}

/**
 * Full-width dropdown for step forms. Uses the same searchable picker as the
 * staff and reports filters, with the selected option's icon on the trigger.
 */
export function FormOptionPicker({
  value,
  onValueChange,
  options,
  placeholder,
  searchPlaceholder,
  emptyMessage,
  disabled,
  className,
}: {
  value: string;
  onValueChange: (value: string) => void;
  options: FormOption[];
  placeholder: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <SearchableOptionListPicker
      selectedValue={value}
      onValueChange={onValueChange}
      options={options}
      includeAllOption={false}
      placeholderLabelWhenAll={placeholder}
      searchPlaceholder={searchPlaceholder}
      emptyMessage={emptyMessage}
      disabled={disabled}
      triggerClassName={cn('h-9 w-full sm:w-full', className)}
    />
  );
}
