'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { AppleIcon, GooglePlayIcon } from '@/lib/icons';
import { ANDROID_APP_URL, IOS_APP_URL, hasIosAppUrl } from '@/lib/app-store-urls';
import { cn } from '@/lib/utils';

type LandingAppStoreButtonsProps = {
  className?: string;
  size?: 'md' | 'lg';
};

function StoreBadge({
  href,
  disabled,
  label,
  store,
  size,
  children,
}: {
  href: string;
  disabled?: boolean;
  label: string;
  store: string;
  size: 'md' | 'lg';
  children: ReactNode;
}) {
  const pad = size === 'lg' ? 'px-5 py-3' : 'px-4 py-2.5';
  const className = cn(
    'font-body inline-flex items-center gap-3 rounded-xl border border-border bg-foreground text-background transition-colors',
    pad,
    disabled
      ? 'pointer-events-none opacity-50'
      : 'hover:opacity-90',
  );

  const content = (
    <>
      {children}
      <span className="flex flex-col items-start text-left leading-tight">
        <span className="text-[10px] uppercase tracking-wide opacity-70">{label}</span>
        <span className="text-sm font-medium">{store}</span>
      </span>
    </>
  );

  if (disabled) {
    return (
      <span className={className} aria-disabled="true" title={store}>
        {content}
      </span>
    );
  }

  return (
    <Link
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      aria-label={store}
    >
      {content}
    </Link>
  );
}

export function LandingAppStoreButtons({
  className,
  size = 'md',
}: LandingAppStoreButtonsProps) {
  const { t } = useTranslation('marketing');
  const iconSize = size === 'lg' ? 28 : 22;

  return (
    <div className={cn('flex flex-wrap items-center justify-center gap-3', className)}>
      <StoreBadge
        href={IOS_APP_URL}
        disabled={!hasIosAppUrl()}
        label={t('landing.stores.downloadOn')}
        store={t('landing.stores.appStore')}
        size={size}
      >
        <AppleIcon size={iconSize} className="shrink-0" />
      </StoreBadge>
      <StoreBadge
        href={ANDROID_APP_URL}
        label={t('landing.stores.getItOn')}
        store={t('landing.stores.googlePlay')}
        size={size}
      >
        <GooglePlayIcon size={iconSize} className="shrink-0" />
      </StoreBadge>
    </div>
  );
}
