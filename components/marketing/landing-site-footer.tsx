'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { BrandMark } from '@/components/brand-mark';
import { LandingAppStoreButtons } from '@/components/landing-app-store-buttons';
import {
  InstagramIcon,
  LinkedInIcon,
  TwitterIcon,
  YoutubeIcon,
} from '@/lib/icons';

export function LandingSiteFooter() {
  const { t } = useTranslation('marketing');
  const year = new Date().getFullYear();

  return (
    <footer className="relative overflow-hidden border-t border-border bg-muted/40 py-12 md:py-16">
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 flex select-none justify-center"
        aria-hidden
      >
        <span className="font-body text-[18vw] font-semibold leading-none tracking-tighter text-foreground/[0.04]">
          LORO
        </span>
      </div>
      <div className="container relative mx-auto px-4 md:px-6">
        <div className="mb-12 flex flex-col items-center gap-4 text-center md:flex-row md:justify-between md:text-left">
          <div>
            <h2 className="font-body text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {t('footer.helpTitle')}
            </h2>
            <p className="font-body mt-2 max-w-md text-sm text-muted-foreground">
              {t('footer.tagline')}
            </p>
          </div>
          <LandingAppStoreButtons />
        </div>

        <div className="flex flex-col items-center gap-10 text-center md:flex-row md:items-start md:justify-between md:text-left">
          <div className="mx-auto flex max-w-xs flex-col items-center space-y-4 md:mx-0 md:items-start">
            <div className="flex items-center gap-2">
              <BrandMark wordmarkClassName="text-xl font-normal tracking-tight text-foreground" />
            </div>
            <p className="font-body text-xs text-muted-foreground">
              © {year} LORO. {t('footer.rights')}
            </p>
            <div className="flex justify-center gap-4 md:justify-start">
              <Link
                href="#"
                className="text-muted-foreground transition-colors hover:text-foreground"
                aria-label="Instagram"
              >
                <InstagramIcon size={20} />
              </Link>
              <Link
                href="#"
                className="text-muted-foreground transition-colors hover:text-foreground"
                aria-label="X"
              >
                <TwitterIcon size={20} />
              </Link>
              <Link
                href="#"
                className="text-muted-foreground transition-colors hover:text-foreground"
                aria-label="YouTube"
              >
                <YoutubeIcon size={20} />
              </Link>
              <Link
                href="#"
                className="text-muted-foreground transition-colors hover:text-foreground"
                aria-label="LinkedIn"
              >
                <LinkedInIcon size={20} />
              </Link>
            </div>
          </div>
          <div className="grid w-full grid-cols-1 justify-items-center gap-8 sm:w-auto sm:grid-cols-3 md:justify-items-start">
            <div className="flex flex-col items-center text-center md:items-start md:text-left">
              <h3 className="font-body mb-4 text-sm font-semibold text-foreground">
                {t('footer.company')}
              </h3>
              <ul className="space-y-3">
                <li>
                  <Link
                    href="/about"
                    className="font-body text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {t('footer.about')}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/customers"
                    className="font-body text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {t('footer.customers')}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/pricing"
                    className="font-body text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {t('footer.pricing')}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/blog"
                    className="font-body text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {t('footer.blog')}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/privacy-policy"
                    className="font-body text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {t('footer.privacyPolicy')}
                  </Link>
                </li>
              </ul>
            </div>
            <div className="flex flex-col items-center text-center md:items-start md:text-left">
              <h3 className="font-body mb-4 text-sm font-semibold text-foreground">
                {t('footer.solutions')}
              </h3>
              <ul className="space-y-3">
                <li>
                  <Link
                    href="/solutions/field-sales"
                    className="font-body text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {t('footer.fieldSales')}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/solutions/visit-tracking"
                    className="font-body text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {t('footer.visitTracking')}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/solutions/route-planning"
                    className="font-body text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {t('footer.routePlanning')}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/integrations"
                    className="font-body text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {t('footer.integrations')}
                  </Link>
                </li>
              </ul>
            </div>
            <div className="flex flex-col items-center text-center md:items-start md:text-left">
              <h3 className="font-body mb-4 text-sm font-semibold text-foreground">
                {t('footer.compare')}
              </h3>
              <ul className="space-y-3">
                <li>
                  <Link
                    href="/compare/skynamo"
                    className="font-body text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {t('footer.vsSkynamo')}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/compare/repsly"
                    className="font-body text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {t('footer.vsRepsly')}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/compare/zoho-crm"
                    className="font-body text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {t('footer.vsZoho')}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/sign-up"
                    className="font-body text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {t('footer.getStarted')}
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
