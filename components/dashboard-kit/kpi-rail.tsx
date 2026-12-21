'use client';

import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { StatCard, type StatCardProps } from './stat-card';

export interface KpiRailCard extends StatCardProps {
  id: string;
}

interface KpiRailProps {
  cards: readonly KpiRailCard[];
  ariaLabel: string;
  className?: string;
  dataTour?: string;
}

const CARD_WIDTH_CLASS = 'w-[240px] shrink-0 snap-start';

/**
 * One horizontal row of KPI cards on every screen size.
 * Swipe or trackpad on small screens; previous/next buttons from `md` up.
 */
export function KpiRail({ cards, ariaLabel, className, dataTour }: KpiRailProps) {
  const { t } = useTranslation('screens');
  const rootRef = useRef<HTMLDivElement>(null);
  const listenersRef = useRef(new Set<() => void>());

  const viewport = useCallback(
    () => rootRef.current?.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]') ?? null,
    []
  );

  const subscribe = useCallback(
    (onChange: () => void) => {
      listenersRef.current.add(onChange);
      const node = viewport();
      node?.addEventListener('scroll', onChange, { passive: true });
      const observer =
        node && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onChange) : null;
      if (node) observer?.observe(node);
      return () => {
        listenersRef.current.delete(onChange);
        node?.removeEventListener('scroll', onChange);
        observer?.disconnect();
      };
    },
    [viewport]
  );

  // Snapshot is a string so React can compare it; "left,right" flags.
  const snapshot = useSyncExternalStore(
    subscribe,
    () => {
      const node = viewport();
      if (!node) return '0,0';
      const max = node.scrollWidth - node.clientWidth;
      return `${node.scrollLeft > 4 ? 1 : 0},${node.scrollLeft < max - 4 ? 1 : 0}`;
    },
    () => '0,0'
  );
  const [canScrollLeft, canScrollRight] = snapshot.split(',').map((flag) => flag === '1');

  // Card count changes alter scrollWidth without a scroll or resize event.
  useEffect(() => {
    for (const listener of listenersRef.current) listener();
  }, [cards.length]);

  function scrollByCard(direction: -1 | 1) {
    const node = viewport();
    if (!node) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    node.scrollBy({ left: direction * 236, behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  if (cards.length === 0) return null;

  return (
    <div ref={rootRef} className={cn('relative', className)} data-tour={dataTour}>
      <ScrollArea className="w-full" aria-label={ariaLabel}>
        <div className="flex snap-x snap-mandatory gap-4 pb-3 md:px-10">
          {cards.map(({ id, className: cardClassName, ...card }) => (
            <StatCard key={id} {...card} className={cn(CARD_WIDTH_CLASS, cardClassName)} />
          ))}
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
      <div className="pointer-events-none absolute inset-y-0 left-0 hidden items-center md:flex">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="pointer-events-auto size-8 rounded-full bg-background shadow-sm"
          disabled={!canScrollLeft}
          onClick={() => scrollByCard(-1)}
          aria-label={t('dashboardKit.railPrevious')}
        >
          <ChevronLeft className="size-4" aria-hidden />
        </Button>
      </div>
      <div className="pointer-events-none absolute inset-y-0 right-0 hidden items-center md:flex">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="pointer-events-auto size-8 rounded-full bg-background shadow-sm"
          disabled={!canScrollRight}
          onClick={() => scrollByCard(1)}
          aria-label={t('dashboardKit.railNext')}
        >
          <ChevronRight className="size-4" aria-hidden />
        </Button>
      </div>
    </div>
  );
}
