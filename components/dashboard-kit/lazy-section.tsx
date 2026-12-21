'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface LazySectionProps {
  id: string;
  title: string;
  description?: string;
  children: ReactNode;
  /** Rendered until the section first nears the viewport. */
  placeholder?: ReactNode;
  /** Mount immediately (e.g. when deep-linked). */
  eager?: boolean;
  className?: string;
  dataTour?: string;
}

/**
 * Anchored page section that only mounts its children once it approaches the viewport,
 * then keeps them mounted so filters and scroll position survive.
 */
export function LazySection({
  id,
  title,
  description,
  children,
  placeholder,
  eager = false,
  className,
  dataTour,
}: LazySectionProps) {
  const ref = useRef<HTMLElement>(null);
  const [hasIntersected, setHasIntersected] = useState(false);
  const isMounted = eager || hasIntersected;
  const headingId = `${id}-heading`;

  // Observe even when eager so the section stays mounted if `eager` later flips off.
  useEffect(() => {
    if (hasIntersected) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setHasIntersected(true);
          observer.disconnect();
        }
      },
      { rootMargin: '400px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasIntersected]);

  return (
    <section
      ref={ref}
      id={id}
      aria-labelledby={headingId}
      data-tour={dataTour}
      className={cn('scroll-mt-16 space-y-4', className)}
    >
      <div className="flex items-center gap-3">
        <span className="h-6 w-1 rounded-full bg-primary" aria-hidden />
        <div className="min-w-0">
          <h2 id={headingId} className="text-base font-semibold tracking-tight text-foreground sm:text-lg">
            {title}
          </h2>
          {description ? (
            <p className="text-xs text-muted-foreground sm:text-sm">{description}</p>
          ) : null}
        </div>
      </div>
      {isMounted ? children : (placeholder ?? <div className="min-h-[320px] animate-pulse rounded-lg bg-muted/40" />)}
    </section>
  );
}
