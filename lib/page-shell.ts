/**
 * Shared page shell layout classes for staff/app content pages.
 * Matches Deliveries: full content column beside the sidebar, no max-width cap.
 */
export const appPageScrollWrapClass = 'h-full overflow-auto';

/** Primary main content shell: full column width + deliveries padding. */
export const appPageMainClass = 'w-full min-w-0 p-4 md:p-6';

/** Underline page tabs (Reports, Knowledge Centre). Apply to `TabsList`. */
export const pageTabListClass =
  'h-auto w-full flex-nowrap justify-start gap-0 overflow-x-auto rounded-none bg-transparent p-0 text-muted-foreground [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden';

/** Underline page tab trigger; pairs with `pageTabListClass`. */
export const pageTabTriggerClass = [
  'relative inline-flex h-auto flex-none items-center gap-2 rounded-none border-0 border-b-2 border-transparent',
  'bg-transparent px-3 pb-2.5 pt-1.5 text-sm font-medium text-muted-foreground shadow-none',
  'ring-offset-background transition-colors',
  'hover:text-foreground',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
  'data-[state=active]:border-violet-600 data-[state=active]:bg-transparent',
  'data-[state=active]:text-foreground data-[state=active]:shadow-none',
].join(' ');
