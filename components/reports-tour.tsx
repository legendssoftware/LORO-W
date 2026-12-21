'use client';

import type { TFunction } from 'i18next';
import type { DriveStep, Driver } from 'driver.js';

export const SEL_REPORTS_NAV = '[data-tour="reports-section-nav"]';
const SEL_RAIL = '[data-tour="dashboard-kpi-rail"]';
const SEL_TARGETS = '[data-tour="reports-targets-toolbar"]';

/** Chunk pill to click so the lazy chunk holding a step's element mounts. */
const PILL_FOR_STEP: Record<string, string> = {
  [SEL_TARGETS]: '[data-tour="reports-section-performance"]',
};

function isOnScreen(selector: string): boolean {
  const node = document.querySelector(selector);
  return node instanceof HTMLElement && node.getClientRects().length > 0;
}

/** Clicks the chunk pill so the lazy chunk mounts and scrolls into view, then re-anchors the popover. */
export function revealReportsStep(stepElement: Element | undefined, activeDriver: Driver): void {
  const stepId = stepElement instanceof HTMLElement ? stepElement.dataset.tour : undefined;
  const entry = Object.entries(PILL_FOR_STEP).find(([selector]) => selector === `[data-tour="${stepId}"]`);
  if (!entry || isOnScreen(entry[0])) return;
  const pill = document.querySelector(entry[1]);
  if (pill instanceof HTMLElement) pill.click();
  window.setTimeout(() => {
    activeDriver.refresh();
  }, 900);
}

/**
 * Report steps for the dashboard tour. Report chunks load lazily, so only steps whose
 * element can be reached (nav pill or already-mounted section) are included.
 */
export function buildDashboardReportsSteps(t: TFunction): DriveStep[] {
  if (!document.querySelector(SEL_REPORTS_NAV)) return [];
  const steps: DriveStep[] = [];

  if (document.querySelector(SEL_RAIL)) {
    steps.push({
      element: SEL_RAIL,
      popover: {
        title: t('tours.reports.header.title'),
        description: t('tours.reports.header.description'),
        side: 'bottom',
        align: 'start',
      },
    });
  }

  steps.push({
    element: SEL_REPORTS_NAV,
    popover: {
      title: t('tours.reports.tabs.title'),
      description: t('tours.reports.tabs.description'),
      side: 'bottom',
      align: 'start',
    },
  });

  const sectionSteps: Array<[string, string]> = [[SEL_TARGETS, 'targets']];
  for (const [selector, key] of sectionSteps) {
    const pill = PILL_FOR_STEP[selector];
    if (!document.querySelector(selector) && !(pill && document.querySelector(pill))) continue;
    steps.push({
      element: selector,
      popover: {
        title: t(`tours.reports.${key}.title`),
        description: t(`tours.reports.${key}.description`),
        side: 'top',
        align: 'center',
      },
    });
  }

  steps.push({
    element: SEL_REPORTS_NAV,
    popover: {
      title: t('tours.reports.tips.title'),
      description: t('tours.reports.tips.description'),
      side: 'top',
      align: 'start',
    },
  });

  return steps;
}
