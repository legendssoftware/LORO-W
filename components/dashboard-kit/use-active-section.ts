'use client';

import { useEffect, useState } from 'react';

/**
 * Tracks which section (by DOM id) is currently in view for scroll-spy navigation.
 * A section counts as active once its top passes the upper third of the viewport.
 * @param ids Section element ids, in document order.
 */
export function useActiveSection(ids: readonly string[]): string | null {
  const [activeId, setActiveId] = useState<string | null>(ids[0] ?? null);
  const key = ids.join('|');

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const visible = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) visible.set(entry.target.id, entry.isIntersecting);
        const firstVisible = ids.find((id) => visible.get(id));
        if (firstVisible) setActiveId(firstVisible);
      },
      { rootMargin: '-20% 0px -65% 0px' }
    );
    for (const id of ids) {
      const node = document.getElementById(id);
      if (node) observer.observe(node);
    }
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` captures `ids` contents
  }, [key]);

  return activeId;
}

/** Smooth-scrolls to a section, honouring reduced-motion preferences. */
export function scrollToSection(id: string): void {
  const node = document.getElementById(id);
  if (!node) return;
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  node.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
}
