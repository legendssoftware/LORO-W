'use client';

import type { TFunction } from 'i18next';
import type { DriveStep } from 'driver.js';
import { NAV_SECTION_ORDER, type NavSectionId } from '@/lib/nav-sections';

/** All sidebar route paths the tour may highlight (staff + client). */
export const NAVIGATION_TOUR_LINK_PATHS = [
  '/dashboard',
  // Cards sits directly under Home in the sidebar (no section of its own).
  '/card-builder',
  '/staff',
  '/wellbeing',
  '/leave',
  '/warnings',
  '/payslips',
  '/documents',
  '/knowledge',
  '/feedback',
  '/visits',
  '/merchandise',
  '/calls',
  '/deliveries',
  '/store-operations',
  '/assets',
  '/planning',
  '/geofences',
  '/iot',
  '/iot/cameras',
  '/leads',
  '/pipeline',
  '/clients',
  '/takeoff',
  '/products',
  '/resellers',
  '/competitors',
  '/visualiser',
  '/sales-tips',
  '/news',
  '/rewards',
  '/loyalty',
  '/claims',
  '/approvals',
  '/reports',
  '/performance',
  '/usage',
  '/store',
  '/orders',
  '/projects',
  '/settings',
  '/banners',
  '/call-quality',
  '/account',
] as const;

export type NavigationTourLinkPath =
  (typeof NAVIGATION_TOUR_LINK_PATHS)[number];

export const SEL_NAV_SIDEBAR = '[data-tour="nav-sidebar"]';
export const SEL_NAV_THEME = '[data-tour="nav-theme"]';
export const SEL_NAV_FAQ = '[data-tour="nav-faq"]';
export const SEL_NAV_SUPPORT = '[data-tour="nav-support"]';
export const SEL_HEADER_USER_PROFILE = '[data-tour="header-user-profile"]';

export function navSectionSelector(sectionId: NavSectionId): string {
  return `[data-tour="nav-section-${sectionId}"]`;
}

export function navLinkSelector(path: string): string {
  return `[data-tour="nav-link-${path}"]`;
}

/** `/iot/cameras` becomes `iot-cameras` so nested paths stay valid i18n keys. */
function pathToLinkKey(path: string): string {
  return path.replace(/^\//, '').replace(/\//g, '-');
}

function isPresent(selector: string): boolean {
  return document.querySelector(selector) !== null;
}

function popoverStep(
  element: string,
  t: TFunction,
  key: string,
  side: 'top' | 'right' | 'bottom' | 'left' = 'right',
  align: 'start' | 'center' | 'end' = 'start'
): DriveStep {
  return {
    element,
    popover: {
      title: t(`tours.navigation.${key}.title`),
      description: t(`tours.navigation.${key}.description`),
      side,
      align,
    },
  };
}

/**
 * Builds home-menu tour steps from anchors currently in the DOM.
 * Only visible (role-filtered) links and sections are included.
 * Section steps target the section label so the card sits on that heading.
 */
export function buildNavigationTourSteps(t: TFunction): DriveStep[] {
  const steps: DriveStep[] = [];

  if (isPresent(SEL_NAV_SIDEBAR)) {
    steps.push(popoverStep(SEL_NAV_SIDEBAR, t, 'welcome', 'right', 'start'));
    steps.push(popoverStep(SEL_NAV_SIDEBAR, t, 'how-menu-works', 'right', 'start'));
  }

  for (const sectionId of NAV_SECTION_ORDER) {
    const selector = navSectionSelector(sectionId);
    if (!isPresent(selector)) continue;
    steps.push(
      popoverStep(selector, t, `sections.${sectionId}`, 'right', 'start')
    );
  }

  for (const path of NAVIGATION_TOUR_LINK_PATHS) {
    const selector = navLinkSelector(path);
    if (!isPresent(selector)) continue;
    const key = `links.${pathToLinkKey(path)}`;
    steps.push(popoverStep(selector, t, key, 'right', 'start'));
  }

  if (isPresent(SEL_NAV_THEME)) {
    // Highlight the footer control for each theme step. The driver overlay sits
    // above the dropdown portal, so we teach Light / Dark / System on the toggle
    // itself rather than opening the menu mid-tour.
    steps.push(popoverStep(SEL_NAV_THEME, t, 'theme.intro', 'right', 'start'));
    steps.push(popoverStep(SEL_NAV_THEME, t, 'theme.light', 'right', 'start'));
    steps.push(popoverStep(SEL_NAV_THEME, t, 'theme.dark', 'right', 'start'));
    steps.push(popoverStep(SEL_NAV_THEME, t, 'theme.system', 'right', 'start'));
  }

  if (isPresent(SEL_NAV_FAQ)) {
    steps.push(popoverStep(SEL_NAV_FAQ, t, 'faq', 'right', 'start'));
  }
  if (isPresent(SEL_NAV_SUPPORT)) {
    steps.push(popoverStep(SEL_NAV_SUPPORT, t, 'support', 'right', 'start'));
  }

  if (isPresent(SEL_HEADER_USER_PROFILE)) {
    steps.push(
      popoverStep(SEL_HEADER_USER_PROFILE, t, 'profile.intro', 'bottom', 'end')
    );
    steps.push(
      popoverStep(SEL_HEADER_USER_PROFILE, t, 'profile.email', 'bottom', 'end')
    );
    steps.push(
      popoverStep(
        SEL_HEADER_USER_PROFILE,
        t,
        'profile.password',
        'bottom',
        'end'
      )
    );
    steps.push(
      popoverStep(SEL_HEADER_USER_PROFILE, t, 'profile.photo', 'bottom', 'end')
    );
  }

  if (isPresent(SEL_NAV_SIDEBAR)) {
    steps.push(popoverStep(SEL_NAV_SIDEBAR, t, 'done', 'right', 'start'));
  }

  return steps;
}

/**
 * Sidebar chrome must exist before the tour starts. Theme menu items are opened
 * on highlight, so they are not required up front.
 */
export function areNavigationTourTargetsReady(): boolean {
  return isPresent(SEL_NAV_SIDEBAR) && isPresent(SEL_HEADER_USER_PROFILE);
}

