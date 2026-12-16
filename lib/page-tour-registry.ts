'use client';

import type { DriveStep } from 'driver.js';
import type { TFunction } from 'i18next';
import { createMonthlyTourStorage } from '@/lib/create-monthly-tour-storage';
import type { TourMonthState } from '@/lib/tour-monthly-persist';

type PopoverSide = 'top' | 'right' | 'bottom' | 'left';
type PopoverAlign = 'start' | 'center' | 'end';

type PageTourStep = {
  anchor: string;
  /** screens catalog key, for example `tours.leave.header.title`. */
  titleKey: string;
  descriptionKey: string;
  side?: PopoverSide;
  align?: PopoverAlign;
  /** Included only when the anchor is in the document at start. */
  optional?: boolean;
};

export type PageTourConfig = {
  path: string;
  read: (userId: string) => TourMonthState | null;
  write: (userId: string, state: TourMonthState) => void;
  /** Tour waits until every one of these anchors exists. */
  required: readonly string[];
  /** Tour also waits until any one of these exists. Use for content that appears after loading. */
  settled?: readonly string[];
  steps: readonly PageTourStep[];
};

function anchor(id: string): string {
  return `[data-tour="${id}"]`;
}

function defineTour(
  path: string,
  storagePrefix: string,
  steps: readonly PageTourStep[],
  options?: { required?: readonly string[]; settled?: readonly string[] },
): PageTourConfig {
  const storage = createMonthlyTourStorage(storagePrefix);
  const required = options?.required ?? [steps[0]?.anchor ?? ''];
  return {
    path,
    read: storage.read,
    write: storage.write,
    required: required.map(anchor),
    settled: options?.settled?.map(anchor),
    steps,
  };
}

function tourKey(tourId: string, slot: string, field: 'title' | 'description'): string {
  return `tours.${tourId}.${slot}.${field}`;
}

/** Display copy lives in `tours.${tourId}.*` (screens.json). Options only toggle optional steps. */
function featureTour(
  path: string,
  tourId: string,
  options?: { actions?: boolean; filters?: boolean },
): PageTourConfig {
  const steps: PageTourStep[] = [
    {
      anchor: `${tourId}-page-header`,
      titleKey: tourKey(tourId, 'welcome', 'title'),
      descriptionKey: tourKey(tourId, 'welcome', 'description'),
      side: 'bottom',
      align: 'start',
    },
    {
      anchor: `${tourId}-page-header`,
      titleKey: tourKey(tourId, 'header', 'title'),
      descriptionKey: tourKey(tourId, 'header', 'description'),
      side: 'bottom',
      align: 'start',
    },
  ];
  if (options?.actions) {
    steps.push({
      anchor: `${tourId}-actions`,
      titleKey: tourKey(tourId, 'actions', 'title'),
      descriptionKey: tourKey(tourId, 'actions', 'description'),
      side: 'bottom',
      align: 'end',
      optional: true,
    });
  }
  if (options?.filters) {
    steps.push({
      anchor: `${tourId}-filters`,
      titleKey: tourKey(tourId, 'filters', 'title'),
      descriptionKey: tourKey(tourId, 'filters', 'description'),
      side: 'bottom',
      align: 'center',
      optional: true,
    });
  }
  steps.push(
    {
      anchor: `${tourId}-content`,
      titleKey: tourKey(tourId, 'content', 'title'),
      descriptionKey: tourKey(tourId, 'content', 'description'),
      side: 'top',
      align: 'center',
      optional: true,
    },
    {
      anchor: `${tourId}-content`,
      titleKey: tourKey(tourId, 'workflow', 'title'),
      descriptionKey: tourKey(tourId, 'workflow', 'description'),
      side: 'top',
      align: 'center',
      optional: true,
    },
    {
      anchor: `${tourId}-tips`,
      titleKey: tourKey(tourId, 'tips', 'title'),
      descriptionKey: tourKey(tourId, 'tips', 'description'),
      side: 'top',
      align: 'start',
      optional: true,
    },
  );

  return defineTour(path, `loro-page-tour-${tourId}-v3`, steps, {
    required: [`${tourId}-page-header`],
    settled: [`${tourId}-content`, `${tourId}-settled`, `${tourId}-tips`],
  });
}

const PAGE_TOURS: Record<string, PageTourConfig> = {
  '/leave': featureTour('/leave', 'leave', { actions: true, filters: true }),
  '/warnings': featureTour('/warnings', 'warnings', { actions: true, filters: true }),
  '/documents': featureTour('/documents', 'documents', { actions: true, filters: true }),
  '/knowledge': defineTour(
    '/knowledge',
    'loro-page-tour-knowledge-v3',
    [
      {
        anchor: 'knowledge-page-header',
        titleKey: 'tours.knowledge.welcome.title',
        descriptionKey: 'tours.knowledge.welcome.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'knowledge-page-header',
        titleKey: 'tours.knowledge.header.title',
        descriptionKey: 'tours.knowledge.header.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'knowledge-tab-policy',
        titleKey: 'tours.knowledge.policies.title',
        descriptionKey: 'tours.knowledge.policies.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'knowledge-tab-datasheet',
        titleKey: 'tours.knowledge.datasheets.title',
        descriptionKey: 'tours.knowledge.datasheets.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'knowledge-pending',
        titleKey: 'tours.knowledge.pending.title',
        descriptionKey: 'tours.knowledge.pending.description',
        side: 'bottom',
        align: 'start',
        optional: true,
      },
      {
        anchor: 'knowledge-filters',
        titleKey: 'tours.knowledge.filters.title',
        descriptionKey: 'tours.knowledge.filters.description',
        side: 'bottom',
        align: 'start',
        optional: true,
      },
      {
        anchor: 'knowledge-actions',
        titleKey: 'tours.knowledge.search.title',
        descriptionKey: 'tours.knowledge.search.description',
        side: 'bottom',
        align: 'end',
        optional: true,
      },
      {
        anchor: 'knowledge-list',
        titleKey: 'tours.knowledge.list.title',
        descriptionKey: 'tours.knowledge.list.description',
        side: 'top',
        align: 'center',
        optional: true,
      },
      {
        anchor: 'knowledge-list',
        titleKey: 'tours.knowledge.workflow.title',
        descriptionKey: 'tours.knowledge.workflow.description',
        side: 'top',
        align: 'center',
        optional: true,
      },
      {
        anchor: 'knowledge-list',
        titleKey: 'tours.knowledge.tips.title',
        descriptionKey: 'tours.knowledge.tips.description',
        side: 'top',
        align: 'start',
        optional: true,
      },

    ],
    {
      required: ['knowledge-page-header', 'knowledge-tab-policy'],
      settled: ['knowledge-list', 'knowledge-settled'],
    },
  ),
  '/feedback': featureTour('/feedback', 'feedback', { filters: true }),
  '/geofences': featureTour('/geofences', 'geofences', { actions: true }),
  '/usage': defineTour(
    '/usage',
    'loro-page-tour-usage-v3',
    [
      {
        anchor: 'usage-page-header',
        titleKey: 'tours.usage.welcome.title',
        descriptionKey: 'tours.usage.welcome.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'usage-page-header',
        titleKey: 'tours.usage.header.title',
        descriptionKey: 'tours.usage.header.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'usage-chart',
        titleKey: 'tours.usage.chart.title',
        descriptionKey: 'tours.usage.chart.description',
        side: 'top',
        align: 'center',
        optional: true,
      },
      {
        anchor: 'usage-licence',
        titleKey: 'tours.usage.licence.title',
        descriptionKey: 'tours.usage.licence.description',
        side: 'top',
        align: 'start',
        optional: true,
      },
      {
        anchor: 'usage-content',
        titleKey: 'tours.usage.content.title',
        descriptionKey: 'tours.usage.content.description',
        side: 'top',
        align: 'center',
        optional: true,
      },
      {
        anchor: 'usage-content',
        titleKey: 'tours.usage.workflow.title',
        descriptionKey: 'tours.usage.workflow.description',
        side: 'top',
        align: 'center',
        optional: true,
      },
      {
        anchor: 'usage-tips',
        titleKey: 'tours.usage.tips.title',
        descriptionKey: 'tours.usage.tips.description',
        side: 'top',
        align: 'start',
        optional: true,
      },
    ],
    {
      required: ['usage-page-header'],
      settled: ['usage-content', 'usage-settled', 'usage-tips'],
    },
  ),
  '/products': featureTour('/products', 'products', { actions: true }),
  '/news': featureTour('/news', 'news', { actions: true }),
  '/banners': featureTour('/banners', 'banners', { actions: true, filters: true }),
  '/call-quality': featureTour('/call-quality', 'callQuality'),
  '/sales-tips': featureTour('/sales-tips', 'sales-tips', { actions: true }),
  '/resellers': featureTour('/resellers', 'resellers', { actions: true }),
  '/rewards': defineTour(
    '/rewards',
    'loro-page-tour-rewards-v3',
    [
      {
        anchor: 'rewards-page-header',
        titleKey: 'tours.rewards.welcome.title',
        descriptionKey: 'tours.rewards.welcome.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'rewards-page-header',
        titleKey: 'tours.rewards.header.title',
        descriptionKey: 'tours.rewards.header.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'rewards-chart',
        titleKey: 'tours.rewards.chart.title',
        descriptionKey: 'tours.rewards.chart.description',
        side: 'top',
        align: 'center',
        optional: true,
      },
      {
        anchor: 'rewards-content',
        titleKey: 'tours.rewards.content.title',
        descriptionKey: 'tours.rewards.content.description',
        side: 'top',
        align: 'center',
        optional: true,
      },
      {
        anchor: 'rewards-content',
        titleKey: 'tours.rewards.workflow.title',
        descriptionKey: 'tours.rewards.workflow.description',
        side: 'top',
        align: 'center',
        optional: true,
      },
      {
        anchor: 'rewards-tips',
        titleKey: 'tours.rewards.tips.title',
        descriptionKey: 'tours.rewards.tips.description',
        side: 'top',
        align: 'start',
        optional: true,
      },
    ],
    {
      required: ['rewards-page-header'],
      settled: ['rewards-content', 'rewards-settled', 'rewards-tips'],
    },
  ),
  '/loyalty': defineTour(
    '/loyalty',
    'loro-page-tour-loyalty-v3',
    [
      {
        anchor: 'loyalty-page-header',
        titleKey: 'tours.loyalty.welcome.title',
        descriptionKey: 'tours.loyalty.welcome.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'loyalty-page-header',
        titleKey: 'tours.loyalty.header.title',
        descriptionKey: 'tours.loyalty.header.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'loyalty-add',
        titleKey: 'tours.loyalty.add.title',
        descriptionKey: 'tours.loyalty.add.description',
        side: 'bottom',
        align: 'start',
        optional: true,
      },
      {
        anchor: 'loyalty-catalogue',
        titleKey: 'tours.loyalty.catalogue.title',
        descriptionKey: 'tours.loyalty.catalogue.description',
        side: 'top',
        align: 'center',
        optional: true,
      },
      {
        anchor: 'loyalty-history',
        titleKey: 'tours.loyalty.history.title',
        descriptionKey: 'tours.loyalty.history.description',
        side: 'top',
        align: 'start',
        optional: true,
      },
      {
        anchor: 'loyalty-content',
        titleKey: 'tours.loyalty.content.title',
        descriptionKey: 'tours.loyalty.content.description',
        side: 'top',
        align: 'center',
        optional: true,
      },
      {
        anchor: 'loyalty-tips',
        titleKey: 'tours.loyalty.tips.title',
        descriptionKey: 'tours.loyalty.tips.description',
        side: 'top',
        align: 'start',
        optional: true,
      },
    ],
    {
      required: ['loyalty-page-header'],
      settled: ['loyalty-content', 'loyalty-settled', 'loyalty-tips'],
    },
  ),
  '/claims': defineTour(
    '/claims',
    'loro-page-tour-claims-v3',
    [
      {
        anchor: 'claims-page-header',
        titleKey: 'tours.claims.welcome.title',
        descriptionKey: 'tours.claims.welcome.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'claims-page-header',
        titleKey: 'tours.claims.header.title',
        descriptionKey: 'tours.claims.header.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'claims-toolbar',
        titleKey: 'tours.claims.toolbar.title',
        descriptionKey: 'tours.claims.toolbar.description',
        side: 'bottom',
        align: 'center',
      },
      {
        anchor: 'claims-folders',
        titleKey: 'tours.claims.folders.title',
        descriptionKey: 'tours.claims.folders.description',
        side: 'bottom',
        align: 'start',
        optional: true,
      },
      {
        anchor: 'claims-list',
        titleKey: 'tours.claims.list.title',
        descriptionKey: 'tours.claims.list.description',
        side: 'top',
        align: 'center',
      },
      {
        anchor: 'claims-list',
        titleKey: 'tours.claims.workflow.title',
        descriptionKey: 'tours.claims.workflow.description',
        side: 'top',
        align: 'center',
        optional: true,
      },
      {
        anchor: 'claims-list',
        titleKey: 'tours.claims.tips.title',
        descriptionKey: 'tours.claims.tips.description',
        side: 'top',
        align: 'start',
        optional: true,
      },

    ],
    { required: ['claims-page-header', 'claims-toolbar', 'claims-list'] },
  ),
  '/iot': defineTour(
    '/iot',
    'loro-page-tour-iot-v3',
    [
      {
        anchor: 'iot-page-header',
        titleKey: 'tours.iot.welcome.title',
        descriptionKey: 'tours.iot.welcome.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'iot-page-header',
        titleKey: 'tours.iot.header.title',
        descriptionKey: 'tours.iot.header.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'iot-toolbar',
        titleKey: 'tours.iot.toolbar.title',
        descriptionKey: 'tours.iot.toolbar.description',
        side: 'bottom',
        align: 'center',
      },
      {
        anchor: 'iot-add-device',
        titleKey: 'tours.iot.add.title',
        descriptionKey: 'tours.iot.add.description',
        side: 'bottom',
        align: 'end',
      },
      {
        anchor: 'iot-grid',
        titleKey: 'tours.iot.grid.title',
        descriptionKey: 'tours.iot.grid.description',
        side: 'top',
        align: 'center',
      },
      {
        anchor: 'iot-grid',
        titleKey: 'tours.iot.workflow.title',
        descriptionKey: 'tours.iot.workflow.description',
        side: 'top',
        align: 'center',
        optional: true,
      },
      {
        anchor: 'iot-grid',
        titleKey: 'tours.iot.tips.title',
        descriptionKey: 'tours.iot.tips.description',
        side: 'top',
        align: 'start',
        optional: true,
      },

    ],
    { required: ['iot-page-header', 'iot-toolbar', 'iot-add-device', 'iot-grid'] },
  ),
  '/approvals': defineTour(
    '/approvals',
    'loro-page-tour-approvals-v3',
    [
      {
        anchor: 'approvals-page-header',
        titleKey: 'tours.approvals.welcome.title',
        descriptionKey: 'tours.approvals.welcome.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'approvals-page-header',
        titleKey: 'tours.approvals.header.title',
        descriptionKey: 'tours.approvals.header.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'approvals-toolbar',
        titleKey: 'tours.approvals.toolbar.title',
        descriptionKey: 'tours.approvals.toolbar.description',
        side: 'bottom',
        align: 'center',
      },
      {
        anchor: 'approvals-list',
        titleKey: 'tours.approvals.list.title',
        descriptionKey: 'tours.approvals.list.description',
        side: 'top',
        align: 'center',
      },
      {
        anchor: 'approvals-list',
        titleKey: 'tours.approvals.workflow.title',
        descriptionKey: 'tours.approvals.workflow.description',
        side: 'top',
        align: 'center',
        optional: true,
      },
      {
        anchor: 'approvals-list',
        titleKey: 'tours.approvals.tips.title',
        descriptionKey: 'tours.approvals.tips.description',
        side: 'top',
        align: 'start',
        optional: true,
      },

    ],
    {
      required: ['approvals-page-header', 'approvals-toolbar'],
      settled: ['approvals-list', 'approvals-settled'],
    },
  ),
  '/payslips': defineTour(
    '/payslips',
    'loro-page-tour-payslips-v3',
    [
      {
        anchor: 'payslips-page-header',
        titleKey: 'tours.payslips.welcome.title',
        descriptionKey: 'tours.payslips.welcome.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'payslips-page-header',
        titleKey: 'tours.payslips.header.title',
        descriptionKey: 'tours.payslips.header.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'payslips-filters',
        titleKey: 'tours.payslips.filters.title',
        descriptionKey: 'tours.payslips.filters.description',
        side: 'bottom',
        align: 'center',
      },
      {
        anchor: 'payslips-table',
        titleKey: 'tours.payslips.table.title',
        descriptionKey: 'tours.payslips.table.description',
        side: 'top',
        align: 'center',
      },
      {
        anchor: 'payslips-table',
        titleKey: 'tours.payslips.workflow.title',
        descriptionKey: 'tours.payslips.workflow.description',
        side: 'top',
        align: 'center',
        optional: true,
      },
      {
        anchor: 'payslips-table',
        titleKey: 'tours.payslips.tips.title',
        descriptionKey: 'tours.payslips.tips.description',
        side: 'top',
        align: 'start',
        optional: true,
      },

    ],
    { required: ['payslips-page-header', 'payslips-filters', 'payslips-table'] },
  ),
  '/competitors': defineTour(
    '/competitors',
    'loro-page-tour-competitors-v3',
    [
      {
        anchor: 'competitors-page-header',
        titleKey: 'tours.competitors.welcome.title',
        descriptionKey: 'tours.competitors.welcome.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'competitors-page-header',
        titleKey: 'tours.competitors.header.title',
        descriptionKey: 'tours.competitors.header.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'competitors-toolbar',
        titleKey: 'tours.competitors.toolbar.title',
        descriptionKey: 'tours.competitors.toolbar.description',
        side: 'bottom',
        align: 'center',
      },
      {
        anchor: 'competitors-add',
        titleKey: 'tours.competitors.add.title',
        descriptionKey: 'tours.competitors.add.description',
        side: 'bottom',
        align: 'end',
        optional: true,
      },
      {
        anchor: 'competitors-grid',
        titleKey: 'tours.competitors.grid.title',
        descriptionKey: 'tours.competitors.grid.description',
        side: 'top',
        align: 'center',
      },
      {
        anchor: 'competitors-grid',
        titleKey: 'tours.competitors.workflow.title',
        descriptionKey: 'tours.competitors.workflow.description',
        side: 'top',
        align: 'center',
        optional: true,
      },
      {
        anchor: 'competitors-grid',
        titleKey: 'tours.competitors.tips.title',
        descriptionKey: 'tours.competitors.tips.description',
        side: 'top',
        align: 'start',
        optional: true,
      },

    ],
    { required: ['competitors-page-header', 'competitors-toolbar', 'competitors-grid'] },
  ),
  '/takeoff': defineTour(
    '/takeoff',
    'loro-page-tour-takeoff-v3',
    [
      {
        anchor: 'takeoff-page-header',
        titleKey: 'tours.takeoff.welcome.title',
        descriptionKey: 'tours.takeoff.welcome.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'takeoff-page-header',
        titleKey: 'tours.takeoff.header.title',
        descriptionKey: 'tours.takeoff.header.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'takeoff-create',
        titleKey: 'tours.takeoff.create.title',
        descriptionKey: 'tours.takeoff.create.description',
        side: 'bottom',
        align: 'end',
      },
      {
        anchor: 'takeoff-list',
        titleKey: 'tours.takeoff.list.title',
        descriptionKey: 'tours.takeoff.list.description',
        side: 'top',
        align: 'center',
      },
      {
        anchor: 'takeoff-list',
        titleKey: 'tours.takeoff.workflow.title',
        descriptionKey: 'tours.takeoff.workflow.description',
        side: 'top',
        align: 'center',
        optional: true,
      },
      {
        anchor: 'takeoff-list',
        titleKey: 'tours.takeoff.tips.title',
        descriptionKey: 'tours.takeoff.tips.description',
        side: 'top',
        align: 'start',
        optional: true,
      },

    ],
    { required: ['takeoff-page-header', 'takeoff-create', 'takeoff-list'] },
  ),
  '/deliveries': defineTour(
    '/deliveries',
    'loro-page-tour-deliveries-v3',
    [
      {
        anchor: 'deliveries-page-header',
        titleKey: 'tours.deliveries.welcome.title',
        descriptionKey: 'tours.deliveries.welcome.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'deliveries-page-header',
        titleKey: 'tours.deliveries.header.title',
        descriptionKey: 'tours.deliveries.header.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'deliveries-toolbar',
        titleKey: 'tours.deliveries.toolbar.title',
        descriptionKey: 'tours.deliveries.toolbar.description',
        side: 'bottom',
        align: 'center',
      },
      {
        anchor: 'deliveries-assign',
        titleKey: 'tours.deliveries.assign.title',
        descriptionKey: 'tours.deliveries.assign.description',
        side: 'bottom',
        align: 'end',
        optional: true,
      },
      {
        anchor: 'deliveries-list',
        titleKey: 'tours.deliveries.list.title',
        descriptionKey: 'tours.deliveries.list.description',
        side: 'top',
        align: 'center',
      },
      {
        anchor: 'deliveries-list',
        titleKey: 'tours.deliveries.workflow.title',
        descriptionKey: 'tours.deliveries.workflow.description',
        side: 'top',
        align: 'center',
        optional: true,
      },
      {
        anchor: 'deliveries-list',
        titleKey: 'tours.deliveries.tips.title',
        descriptionKey: 'tours.deliveries.tips.description',
        side: 'top',
        align: 'start',
        optional: true,
      },

    ],
    { required: ['deliveries-page-header', 'deliveries-toolbar', 'deliveries-list'] },
  ),
  '/store-operations': defineTour(
    '/store-operations',
    'loro-page-tour-store-operations-v3',
    [
      {
        anchor: 'store-operations-page-header',
        titleKey: 'tours.store-operations.welcome.title',
        descriptionKey: 'tours.store-operations.welcome.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'store-operations-page-header',
        titleKey: 'tours.store-operations.header.title',
        descriptionKey: 'tours.store-operations.header.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'store-operations-tabs',
        titleKey: 'tours.store-operations.tabs.title',
        descriptionKey: 'tours.store-operations.tabs.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'store-operations-filters',
        titleKey: 'tours.store-operations.filters.title',
        descriptionKey: 'tours.store-operations.filters.description',
        side: 'bottom',
        align: 'center',
      },
      {
        anchor: 'store-operations-summary',
        titleKey: 'tours.store-operations.summary.title',
        descriptionKey: 'tours.store-operations.summary.description',
        side: 'bottom',
        align: 'center',
        optional: true,
      },
      {
        anchor: 'store-operations-stores',
        titleKey: 'tours.store-operations.stores.title',
        descriptionKey: 'tours.store-operations.stores.description',
        side: 'top',
        align: 'center',
        optional: true,
      },
      {
        anchor: 'store-operations-stores',
        titleKey: 'tours.store-operations.workflow.title',
        descriptionKey: 'tours.store-operations.workflow.description',
        side: 'top',
        align: 'center',
        optional: true,
      },
      {
        anchor: 'store-operations-stores',
        titleKey: 'tours.store-operations.tips.title',
        descriptionKey: 'tours.store-operations.tips.description',
        side: 'top',
        align: 'start',
        optional: true,
      },

    ],
    {
      required: ['store-operations-page-header', 'store-operations-tabs', 'store-operations-filters'],
      settled: ['store-operations-settled'],
    },
  ),
  '/store': defineTour(
    '/store',
    'loro-page-tour-store-v3',
    [
      {
        anchor: 'store-page-header',
        titleKey: 'tours.store.welcome.title',
        descriptionKey: 'tours.store.welcome.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'store-page-header',
        titleKey: 'tours.store.header.title',
        descriptionKey: 'tours.store.header.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'store-toolbar',
        titleKey: 'tours.store.toolbar.title',
        descriptionKey: 'tours.store.toolbar.description',
        side: 'bottom',
        align: 'center',
      },
      {
        anchor: 'store-catalogue',
        titleKey: 'tours.store.catalogue.title',
        descriptionKey: 'tours.store.catalogue.description',
        side: 'top',
        align: 'center',
      },
      {
        anchor: 'store-catalogue',
        titleKey: 'tours.store.workflow.title',
        descriptionKey: 'tours.store.workflow.description',
        side: 'top',
        align: 'center',
        optional: true,
      },
      {
        anchor: 'store-catalogue',
        titleKey: 'tours.store.tips.title',
        descriptionKey: 'tours.store.tips.description',
        side: 'top',
        align: 'start',
        optional: true,
      },

    ],
    { required: ['store-page-header', 'store-toolbar', 'store-catalogue'] },
  ),
  '/orders': defineTour(
    '/orders',
    'loro-page-tour-orders-v3',
    [
      {
        anchor: 'orders-page-header',
        titleKey: 'tours.orders.welcome.title',
        descriptionKey: 'tours.orders.welcome.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'orders-page-header',
        titleKey: 'tours.orders.header.title',
        descriptionKey: 'tours.orders.header.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'orders-new',
        titleKey: 'tours.orders.create.title',
        descriptionKey: 'tours.orders.create.description',
        side: 'bottom',
        align: 'end',
      },
      {
        anchor: 'orders-board',
        titleKey: 'tours.orders.board.title',
        descriptionKey: 'tours.orders.board.description',
        side: 'top',
        align: 'center',
      },
      {
        anchor: 'orders-board',
        titleKey: 'tours.orders.workflow.title',
        descriptionKey: 'tours.orders.workflow.description',
        side: 'top',
        align: 'center',
        optional: true,
      },
      {
        anchor: 'orders-board',
        titleKey: 'tours.orders.tips.title',
        descriptionKey: 'tours.orders.tips.description',
        side: 'top',
        align: 'start',
        optional: true,
      },

    ],
    {
      required: ['orders-page-header', 'orders-new'],
      settled: ['orders-board'],
    },
  ),
  '/projects': defineTour(
    '/projects',
    'loro-page-tour-projects-v3',
    [
      {
        anchor: 'projects-page-header',
        titleKey: 'tours.projects.welcome.title',
        descriptionKey: 'tours.projects.welcome.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'projects-page-header',
        titleKey: 'tours.projects.header.title',
        descriptionKey: 'tours.projects.header.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'projects-create',
        titleKey: 'tours.projects.create.title',
        descriptionKey: 'tours.projects.create.description',
        side: 'bottom',
        align: 'end',
      },
      {
        anchor: 'projects-filters',
        titleKey: 'tours.projects.filters.title',
        descriptionKey: 'tours.projects.filters.description',
        side: 'bottom',
        align: 'center',
      },
      {
        anchor: 'projects-grid',
        titleKey: 'tours.projects.grid.title',
        descriptionKey: 'tours.projects.grid.description',
        side: 'top',
        align: 'center',
      },
      {
        anchor: 'projects-grid',
        titleKey: 'tours.projects.workflow.title',
        descriptionKey: 'tours.projects.workflow.description',
        side: 'top',
        align: 'center',
        optional: true,
      },
      {
        anchor: 'projects-grid',
        titleKey: 'tours.projects.tips.title',
        descriptionKey: 'tours.projects.tips.description',
        side: 'top',
        align: 'start',
        optional: true,
      },

    ],
    { required: ['projects-page-header', 'projects-create', 'projects-filters', 'projects-grid'] },
  ),
  '/card-builder': defineTour(
    '/card-builder',
    'loro-page-tour-card-builder-v3',
    [
      {
        anchor: 'card-builder-toolbar',
        titleKey: 'tours.card-builder.welcome.title',
        descriptionKey: 'tours.card-builder.welcome.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'card-builder-toolbar',
        titleKey: 'tours.card-builder.toolbar.title',
        descriptionKey: 'tours.card-builder.toolbar.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'card-builder-editor',
        titleKey: 'tours.card-builder.editor.title',
        descriptionKey: 'tours.card-builder.editor.description',
        side: 'right',
        align: 'start',
        optional: true,
      },
      {
        anchor: 'card-builder-preview',
        titleKey: 'tours.card-builder.preview.title',
        descriptionKey: 'tours.card-builder.preview.description',
        side: 'bottom',
        align: 'center',
      },
      {
        anchor: 'card-builder-templates',
        titleKey: 'tours.card-builder.templates.title',
        descriptionKey: 'tours.card-builder.templates.description',
        side: 'left',
        align: 'start',
        optional: true,
      },
      {
        anchor: 'card-builder-preview',
        titleKey: 'tours.card-builder.tips.title',
        descriptionKey: 'tours.card-builder.tips.description',
        side: 'top',
        align: 'center',
        optional: true,
      },
    ],
    { required: ['card-builder-toolbar', 'card-builder-preview'] },
  ),
  '/card-builder/cards': defineTour(
    '/card-builder/cards',
    'loro-page-tour-cards-list-v3',
    [
      {
        anchor: 'cards-list-page-header',
        titleKey: 'tours.cards-list.welcome.title',
        descriptionKey: 'tours.cards-list.welcome.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'cards-list-page-header',
        titleKey: 'tours.cards-list.header.title',
        descriptionKey: 'tours.cards-list.header.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'cards-list-create',
        titleKey: 'tours.cards-list.create.title',
        descriptionKey: 'tours.cards-list.create.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'cards-list-content',
        titleKey: 'tours.cards-list.content.title',
        descriptionKey: 'tours.cards-list.content.description',
        side: 'top',
        align: 'center',
        optional: true,
      },
      {
        anchor: 'cards-list-content',
        titleKey: 'tours.cards-list.tips.title',
        descriptionKey: 'tours.cards-list.tips.description',
        side: 'top',
        align: 'start',
        optional: true,
      },
    ],
    { required: ['cards-list-page-header', 'cards-list-create'] },
  ),
  '/account': defineTour(
    '/account',
    'loro-page-tour-account-v3',
    [
      {
        anchor: 'account-page-header',
        titleKey: 'tours.account.welcome.title',
        descriptionKey: 'tours.account.welcome.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'account-page-header',
        titleKey: 'tours.account.header.title',
        descriptionKey: 'tours.account.header.description',
        side: 'bottom',
        align: 'start',
      },
      {
        anchor: 'account-edit',
        titleKey: 'tours.account.edit.title',
        descriptionKey: 'tours.account.edit.description',
        side: 'bottom',
        align: 'end',
      },
      {
        anchor: 'account-profile',
        titleKey: 'tours.account.profile.title',
        descriptionKey: 'tours.account.profile.description',
        side: 'top',
        align: 'center',
      },
      {
        anchor: 'account-details',
        titleKey: 'tours.account.details.title',
        descriptionKey: 'tours.account.details.description',
        side: 'top',
        align: 'center',
        optional: true,
      },
      {
        anchor: 'account-profile',
        titleKey: 'tours.account.workflow.title',
        descriptionKey: 'tours.account.workflow.description',
        side: 'top',
        align: 'center',
        optional: true,
      },
      {
        anchor: 'account-profile',
        titleKey: 'tours.account.tips.title',
        descriptionKey: 'tours.account.tips.description',
        side: 'top',
        align: 'start',
        optional: true,
      },

    ],
    {
      required: ['account-page-header', 'account-edit'],
      settled: ['account-profile'],
    },
  ),
};

export function getPageTour(pathname: string): PageTourConfig | undefined {
  return PAGE_TOURS[pathname];
}

export function hasRegistryPageTour(pathname: string): boolean {
  return Object.prototype.hasOwnProperty.call(PAGE_TOURS, pathname);
}

export function arePageTourTargetsReady(config: PageTourConfig): boolean {
  const requiredReady = config.required.every((selector) => document.querySelector(selector) !== null);
  if (!requiredReady) return false;
  if (!config.settled || config.settled.length === 0) return true;
  return config.settled.some((selector) => document.querySelector(selector) !== null);
}

/** An anchor that exists but has no layout box (for example `display: none` below a breakpoint) cannot be highlighted. */
function isAnchorVisible(selector: string): boolean {
  const node = document.querySelector(selector);
  return node !== null && node.getClientRects().length > 0;
}

export function buildPageTourSteps(config: PageTourConfig, t: TFunction): DriveStep[] {
  return config.steps
    .filter((step) => !step.optional || isAnchorVisible(anchor(step.anchor)))
    .map((step) => ({
      element: anchor(step.anchor),
      popover: {
        title: t(step.titleKey),
        description: t(step.descriptionKey),
        side: step.side ?? 'bottom',
        align: step.align ?? 'start',
      },
    }));
}
