'use client';

import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { DialogCloseButton } from '@/components/dialog-close-button';

import { DIALOG_MOBILE_WIDTH_CLASS } from '@/lib/dialog-width';

/** Standard `DialogContent` class for detail modals (padding, scroll, width). */
export const DETAIL_DIALOG_CONTENT_CLASS =
  `${DIALOG_MOBILE_WIDTH_CLASS} md:w-full md:max-w-2xl max-h-[90vh] overflow-y-auto p-6 pt-12 pr-14`;

/** Wider variant for lead detail (70% viewport from md up). */
export const LEAD_DETAIL_DIALOG_CONTENT_CLASS =
  `${DIALOG_MOBILE_WIDTH_CLASS} md:w-full md:max-w-[70vw] max-h-[90vh] overflow-y-auto p-6 pt-12 pr-14`;

/** Wider variant for approval detail so source-item fields fit three columns. */
export const APPROVAL_DETAIL_DIALOG_CONTENT_CLASS =
  `${DIALOG_MOBILE_WIDTH_CLASS} md:w-full md:max-w-[70vw] max-h-[90vh] overflow-y-auto p-6 pt-12 pr-14`;

/** Narrower variant for nested edit/confirm dialogs. */
export const DETAIL_DIALOG_SMALL_CONTENT_CLASS =
  `${DIALOG_MOBILE_WIDTH_CLASS} md:w-full md:max-w-md max-h-[90vh] overflow-y-auto p-6 pt-12 pr-14`;

/** Two-column grid for label/value pairs in detail views. */
export const DETAIL_FIELD_GRID_CLASS = 'grid grid-cols-2 gap-x-6 gap-y-3';

/** Three-column grid for approval source-item fields. */
export const APPROVAL_DETAIL_FIELD_GRID_CLASS =
  'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3';

export function DetailSectionHeading({
  title,
  icon: Icon,
  action,
}: {
  title: string;
  icon: LucideIcon;
  action?: ReactNode;
}) {
  return (
    <h4 className="mb-2 flex items-center justify-between gap-2 font-semibold">
      <span className="flex items-center gap-2">
        <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        {title}
      </span>
      {action}
    </h4>
  );
}

export function DetailFieldRow({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
}) {
  return (
    <div>
      <span className="text-muted-foreground flex items-center gap-1.5">
        <Icon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
        {label}
      </span>
      <div className="font-medium">{value}</div>
    </div>
  );
}

export function DetailDialogCloseButton() {
  return <DialogCloseButton />;
}
