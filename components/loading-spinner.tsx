'use client';

import { AssistantAiLoader } from '@/components/assistant/assistant-ai-loader';
import { AssistantMark } from '@/components/assistant/assistant-mark';
import { cn } from '@/lib/utils';

/**
 * Default app loader: glowing orb with the parrot mark.
 * Use for token loading, page loading, or any async wait state.
 */
export function LoadingSpinner({
  className,
  wrapperClassName,
}: {
  /** Optional class for the outer wrapper (e.g. py-12, min-h). */
  wrapperClassName?: string;
  /** Optional class for the orb. */
  className?: string;
} = {}) {
  return (
    <div
      className={cn('flex w-full items-center justify-center', wrapperClassName)}
      role="status"
      aria-label="Loading"
    >
      <span className="relative grid place-items-center">
        <AssistantAiLoader size={1} className={className} />
        <AssistantMark className="pointer-events-none absolute z-10 h-9 drop-shadow-md" />
      </span>
    </div>
  );
}
