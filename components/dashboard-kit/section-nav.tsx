'use client';

import { useEffect, useRef, type ComponentType } from 'react';
import { cn } from '@/lib/utils';
import { scrollToSection, useActiveSection } from './use-active-section';

export interface SectionNavItem {
  id: string;
  label: string;
  icon?: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

interface SectionNavProps {
  items: readonly SectionNavItem[];
  ariaLabel: string;
  className?: string;
  /** Prefix for `data-tour` attributes on each pill (e.g. `reports-section`). */
  tourPrefix?: string;
  dataTour?: string;
}

/**
 * Sticky, horizontally scrollable pill navigation with scroll-spy.
 * Clicking a pill scrolls to the section and updates the URL hash without a navigation.
 */
export function SectionNav({ items, ariaLabel, className, tourPrefix, dataTour }: SectionNavProps) {
  const activeId = useActiveSection(items.map((item) => item.id));
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!activeId || !listRef.current) return;
    const pill = listRef.current.querySelector<HTMLElement>(`[data-section-pill="${activeId}"]`);
    pill?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [activeId]);

  function handleClick(id: string) {
    scrollToSection(id);
    window.history.replaceState(null, '', `#${id}`);
    // Lazy sections above the target mount during the scroll and shift layout; correct once settled.
    window.setTimeout(() => scrollToSection(id), 700);
  }

  return (
    <nav
      aria-label={ariaLabel}
      data-tour={dataTour}
      className={cn(
        'sticky top-0 z-20 -mx-4 border-b border-border/60 bg-background/90 px-4 py-2 backdrop-blur supports-[backdrop-filter]:bg-background/75 md:-mx-6 md:px-6',
        className
      )}
    >
      <div
        ref={listRef}
        className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              data-section-pill={item.id}
              data-tour={tourPrefix ? `${tourPrefix}-${item.id}` : undefined}
              aria-current={isActive ? 'location' : undefined}
              onClick={() => handleClick(item.id)}
              className={cn(
                'inline-flex flex-none items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isActive
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
              )}
            >
              {Icon ? <Icon className="size-4 shrink-0" aria-hidden /> : null}
              {item.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
