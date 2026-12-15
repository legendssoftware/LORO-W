'use client';

import type { TFunction } from 'i18next';

export const DRIVER_TOUR_POPOVER_CLASS = 'loro-driver-tour';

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
    ...tourButtonLabels(tCommon),
  };
}
