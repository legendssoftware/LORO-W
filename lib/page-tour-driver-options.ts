'use client';

import type { TFunction } from 'i18next';
import type { PopoverDOM } from 'driver.js';
import { TOURS_SKIP_ALL_EVENT } from '@/lib/tours-disabled-storage';

export const DRIVER_TOUR_POPOVER_CLASS = 'loro-driver-tour';

const SVG_NS = 'http://www.w3.org/2000/svg';
const SKIP_ROW_ATTR = 'data-loro-tour-skip';

/** Next, Previous, and Done from the common catalog. Pass the `common` translator. */
export function tourButtonLabels(t: TFunction): {
  nextBtnText: string;
  prevBtnText: string;
  doneBtnText: string;
} {
  return {
    nextBtnText: t('next'),
    prevBtnText: t('previous'),
    doneBtnText: t('done'),
  };
}

/** Same X glyph as the modal close button (lucide `X`). */
function buildCloseIcon(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '16');
  svg.setAttribute('height', '16');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  for (const d of ['M18 6 6 18', 'm6 6 12 12']) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
  }
  return svg;
}

/**
 * Swaps driver.js's text "x" for a red X icon button (matching modal close) and adds a
 * "Skip all tours" link. Close still pauses; Skip persists via `TOURS_SKIP_ALL_EVENT`.
 */
export function decorateTourPopover(popover: PopoverDOM, tCommon: TFunction): void {
  const closeLabel = tCommon('close');
  popover.closeButton.replaceChildren(buildCloseIcon());
  popover.closeButton.setAttribute('aria-label', closeLabel);
  popover.closeButton.setAttribute('title', closeLabel);

  if (popover.wrapper.querySelector(`[${SKIP_ROW_ATTR}]`)) return;
  const row = document.createElement('div');
  row.setAttribute(SKIP_ROW_ATTR, 'true');
  row.className = 'loro-driver-tour-skip';
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = tCommon('skipAllTours');
  button.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    window.dispatchEvent(new Event(TOURS_SKIP_ALL_EVENT));
  });
  row.appendChild(button);
  popover.wrapper.appendChild(row);
}

/**
 * Shared driver.js flags for cancelable page tours (Close / Esc = pause).
 * Pass the `common` translator for button labels.
 */
export function pageTourDriverOptions(tCommon: TFunction) {
  return {
    showProgress: true as const,
    smoothScroll: true as const,
    allowClose: true as const,
    overlayClickBehavior: 'none' as const,
    showButtons: ['next', 'previous', 'close'] as Array<
      'next' | 'previous' | 'close'
    >,
    popoverClass: DRIVER_TOUR_POPOVER_CLASS,
    closeBtnLabel: tCommon('close'),
    onPopoverRender: (popover: PopoverDOM) => decorateTourPopover(popover, tCommon),
    ...tourButtonLabels(tCommon),
  };
}
