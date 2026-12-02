'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

/** FAQ item ids — order matches HOME_FAQS (JSON-LD stays English in lib/seo/home-faqs.ts). */
const FAQ_IDS = [
  'whatIs',
  'whoFor',
  'offline',
  'erp',
  'difference',
  'enterprise',
  'modules',
  'getStarted',
] as const;

export function LandingFaqSection() {
  const { t } = useTranslation('marketing');

  return (
    <section
      id="faq"
      className="relative flex min-h-screen w-full flex-col justify-center bg-background py-16 md:py-24"
      aria-labelledby="landing-faq-heading"
    >
      <div className="container mx-auto max-w-3xl px-4 md:px-6">
        <h2
          id="landing-faq-heading"
          className="font-body mb-3 text-center text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
        >
          {t('landing.faq.title')}{' '}
          <span className="font-serif italic font-normal">
            {t('landing.faq.titleItalic')}
          </span>
        </h2>
        <p className="font-body mb-10 text-center text-sm text-muted-foreground">
          {t('landing.faq.lead')}
        </p>
        <Accordion
          type="single"
          collapsible
          defaultValue={FAQ_IDS[0]}
          className="space-y-3"
        >
          {FAQ_IDS.map((id) => (
            <AccordionItem
              key={id}
              value={id}
              className="rounded-2xl border border-border bg-muted/40 px-5 border-b-0"
            >
              <AccordionTrigger className="font-body py-4 text-left text-base font-medium text-foreground hover:no-underline">
                {t(`landing.faq.items.${id}.question`)}
              </AccordionTrigger>
              <AccordionContent className="font-body pb-4 text-sm leading-relaxed text-muted-foreground">
                {t(`landing.faq.items.${id}.answer`)}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
        <p className="mt-8 text-center text-sm text-muted-foreground">
          <Link href="/blog" className="text-sky-600 underline hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300">
            {t('landing.faq.blogLink')}
          </Link>{' '}
          {t('landing.faq.or')}{' '}
          <Link
            href="/compare/skynamo"
            className="text-sky-600 underline hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300"
          >
            {t('landing.faq.compareLink')}
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
