import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Square icon button on mobile; expands with padding from `md` up. */
export const COMPACT_MOBILE_ACTION_CLASS =
  'h-9 w-9 shrink-0 px-0 md:w-auto md:px-3';

/** Hide action/filter labels below the `md` breakpoint. */
export const COMPACT_MOBILE_LABEL_CLASS = 'hidden md:inline';

/** Icon spacing: no right margin when label is hidden on mobile. */
export const COMPACT_MOBILE_ICON_CLASS = 'size-4 shrink-0 md:mr-2';

/**
 * Toolbar row: history/nav arrows stay left; filters + actions push right on small screens.
 * From `md` up the row flows start-aligned like a normal desktop toolbar.
 */
export const COMPACT_MOBILE_TOOLBAR_CLASS =
  'flex w-full min-w-0 flex-wrap items-center justify-between gap-2 md:justify-start';

/** Left cluster for undo/redo or prev/next arrows. */
export const COMPACT_MOBILE_TOOLBAR_LEADING_CLASS =
  'flex shrink-0 items-center gap-2';

/** Right cluster for filters then action buttons. */
export const COMPACT_MOBILE_TOOLBAR_TRAILING_CLASS =
  'flex min-w-0 flex-wrap items-center justify-end gap-2 md:ml-auto md:justify-start';

/**
 * Merges compact-mobile action sizing into a button className.
 */
export function compactMobileActionClass(className?: string): string {
  return cn(COMPACT_MOBILE_ACTION_CLASS, className);
}

type CompactMobileLabelProps = {
  children: ReactNode;
  className?: string;
};

/**
 * Visible action/filter label from `md` up; hidden on small screens (use with aria-label).
 */
export function CompactMobileLabel({ children, className }: CompactMobileLabelProps) {
  return <span className={cn(COMPACT_MOBILE_LABEL_CLASS, className)}>{children}</span>;
}
