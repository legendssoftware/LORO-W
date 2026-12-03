'use client';

import Link from 'next/link';
import Image from 'next/image';
import { CheckIcon } from '@/lib/icons';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { PageTransition } from '@/components/animations/page-transition';
import { MotionSection } from '@/components/animations/motion-section';
import { StaggerContainer } from '@/components/animations/stagger-container';
import { StaggerItem } from '@/components/animations/stagger-item';
import { FadeIn } from '@/components/animations/fade-in';
import { ScrollToTop } from '@/components/animations/scroll-to-top';
import { LandingAppStoreButtons } from '@/components/landing-app-store-buttons';
import { LandingFaqSection } from '@/components/landing-faq-section';
import { LandingSiteFooter } from '@/components/marketing/landing-site-footer';
import { LandingSiteHeader } from '@/components/marketing/landing-site-header';
import { SmoothScroll } from '@/components/smooth-scroll';
import { ANDROID_APP_URL } from '@/lib/app-store-urls';
import { LANDING_IMAGES } from '@/lib/landing-images';

const STAT_ITEMS = [
  { key: 'businesses', value: '2K+' },
  { key: 'partners', value: '120+' },
  { key: 'fieldUsers', value: '800+' },
  { key: 'spaces', value: '2K+' },
] as const;

const SUITE_FEATURES = [
  'smartLead',
  'pipelineByStage',
  'taskProject',
  'liveAnalytics',
  'erpIntegration',
  'workflowAutomation',
] as const;

const INTEGRATION_KEYS = ['sage', 'acumatica', 'sap', 'erp', 'clerk'] as const;

const OPS_BLOCKS = ['erpSync', 'statusClarity', 'operationalControl'] as const;

const PRICING_TIERS = [
  { key: 'trial', featured: false, href: ANDROID_APP_URL, external: true },
  { key: 'growing', featured: true, href: '/sign-up', external: false },
  { key: 'enterprise', featured: false, href: '/sign-up', external: false },
] as const;

const TESTIMONIAL_KEYS = ['one', 'two', 'three'] as const;

const FEATURE_EMOJIS: Record<(typeof SUITE_FEATURES)[number], string> = {
  smartLead: '📊',
  pipelineByStage: '📋',
  taskProject: '✅',
  liveAnalytics: '📈',
  erpIntegration: '🔗',
  workflowAutomation: '⚙️',
};

export function LandingPage() {
  const { t } = useTranslation('marketing');

  return (
    <PageTransition>
      <div className="landing-surface min-h-screen bg-background text-foreground">
        <div className="flex flex-col">
          <SmoothScroll />
          <FadeIn duration={0.8}>
            <LandingSiteHeader />
          </FadeIn>

          <main className="flex-1">
            {/* Hero — full-bleed cover + copy / CTAs */}
            <MotionSection
              className="relative -mt-16 flex min-h-screen flex-col justify-center overflow-hidden py-24 md:py-28"
              duration={0.8}
            >
              <Image
                src={LANDING_IMAGES.heroAbstract}
                alt={t('landing.imageAlt.hero')}
                fill
                priority
                sizes="100vw"
                className="object-cover object-center"
              />
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/70 via-black/60 to-black/75"
                aria-hidden
              />

              <div className="container relative mx-auto px-4 md:px-6">
                <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
                  <StaggerContainer
                    className="flex flex-col items-center gap-5"
                    delay={0.15}
                    staggerChildren={0.1}
                  >
                    <StaggerItem>
                      <h1 className="font-body text-3xl font-semibold tracking-tight text-white sm:text-4xl md:text-5xl lg:text-6xl">
                        {t('landing.headline')}{' '}
                        <span className="font-serif italic font-normal text-white/90">
                          {t('landing.headlineItalic')}
                        </span>
                      </h1>
                    </StaggerItem>
                    <StaggerItem>
                      <p className="font-body mx-auto max-w-[560px] text-sm text-white/80 md:text-base">
                        {t('landing.subheadline')}
                      </p>
                    </StaggerItem>
                    <StaggerItem>
                      <div className="mt-1 flex flex-wrap items-center justify-center gap-3">
                        <Button
                          asChild
                          className="font-body rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 border-0"
                          size="lg"
                        >
                          <Link href="/sign-up">{t('landing.getStarted')}</Link>
                        </Button>
                        <Button
                          asChild
                          variant="outline"
                          className="font-body rounded-xl border-white/40 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20 hover:text-white"
                          size="lg"
                        >
                          <Link href="#features">{t('landing.watchDemo')}</Link>
                        </Button>
                      </div>
                    </StaggerItem>
                    <StaggerItem>
                      <div className="flex flex-col items-center gap-2 pt-1">
                        <div className="flex -space-x-2">
                          {['SM', 'JT', 'PR', 'AK'].map((initials) => (
                            <div
                              key={initials}
                              className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white/30 bg-gradient-to-br from-slate-300 to-slate-400 text-[10px] font-medium text-slate-800"
                            >
                              {initials}
                            </div>
                          ))}
                        </div>
                        <p className="font-body flex items-center gap-1.5 text-xs text-white/75">
                          <span className="text-amber-300" aria-hidden>
                            ★★★★★
                          </span>
                          {t('landing.community')}
                        </p>
                      </div>
                    </StaggerItem>
                  </StaggerContainer>
                </div>
              </div>
            </MotionSection>

            {/* Integrations */}
            <section className="border-y border-border bg-card py-14 md:py-16">
              <div className="container mx-auto px-4 md:px-6">
                <p className="font-body mb-8 text-center text-sm text-muted-foreground md:text-base">
                  {t('landing.integrationsTitle')}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4 md:gap-x-14">
                  {INTEGRATION_KEYS.map((key) => (
                    <span
                      key={key}
                      className="font-body text-sm font-semibold tracking-wide text-muted-foreground/70 md:text-base"
                    >
                      {t(`landing.integrations.${key}`)}
                    </span>
                  ))}
                </div>
              </div>
            </section>

            {/* Reach + globe */}
            <MotionSection
              className="flex min-h-screen flex-col justify-center bg-muted/40 py-16 md:py-24"
              direction="up"
              id="solutions"
            >
              <div className="container mx-auto px-4 md:px-6">
                <div className="mx-auto mb-10 max-w-2xl text-center">
                  <h2 className="font-body text-2xl font-semibold tracking-tight text-foreground sm:text-3xl md:text-4xl">
                    {t('landing.reachTitle')}{' '}
                    <span className="font-serif italic font-normal">
                      {t('landing.reachTitleItalic')}
                    </span>
                  </h2>
                  <p className="font-body mt-3 text-sm text-muted-foreground">
                    {t('landing.reachBody')}
                  </p>
                </div>
                <motion.div
                  className="relative mx-auto mb-12 aspect-[16/9] max-w-4xl overflow-hidden rounded-3xl bg-card"
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6 }}
                  viewport={{ once: true }}
                >
                  <Image
                    src={LANDING_IMAGES.reachGlobe}
                    fill
                    alt={t('landing.imageAlt.office')}
                    className="object-cover object-center"
                    sizes="(max-width: 768px) 100vw, 900px"
                  />
                </motion.div>
                <div className="grid grid-cols-2 gap-6 gap-y-10 sm:gap-8 md:grid-cols-4 md:gap-12">
                  {STAT_ITEMS.map((stat) => (
                    <div key={stat.key} className="text-center">
                      <p className="font-body text-xs uppercase tracking-wide text-muted-foreground">
                        {t(`landing.stats.${stat.key}.label`)}
                      </p>
                      <p className="font-body mt-1 text-3xl font-semibold text-foreground md:text-4xl">
                        {stat.value}
                      </p>
                      <p className="font-body mt-1 text-xs text-muted-foreground">
                        {t(`landing.stats.${stat.key}.sub`)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </MotionSection>

            {/* Suite — lady + 6 reasons */}
            <MotionSection
              className="flex min-h-screen flex-col justify-center bg-background py-16 md:py-24"
              direction="up"
              id="features"
            >
              <div className="container mx-auto px-4 md:px-6">
                <div className="mb-12 max-w-2xl">
                  <h2 className="font-body text-2xl font-semibold tracking-tight text-foreground sm:text-3xl md:text-4xl">
                    {t('landing.suiteTitle')}
                  </h2>
                  <p className="font-body mt-3 text-sm text-muted-foreground">
                    {t('landing.suiteBody')}
                  </p>
                </div>
                <div className="grid items-stretch gap-8 lg:grid-cols-2">
                  <motion.div
                    className="relative min-h-[360px] overflow-hidden rounded-2xl bg-muted lg:min-h-full"
                    initial={{ opacity: 0, x: -16 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.6 }}
                    viewport={{ once: true }}
                  >
                    <Image
                      src={LANDING_IMAGES.suiteProfessional}
                      fill
                      alt={t('landing.imageAlt.suite')}
                      className="object-cover"
                      sizes="(max-width: 1024px) 100vw, 50vw"
                    />
                  </motion.div>
                  <div className="flex flex-col gap-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      {SUITE_FEATURES.map((key, i) => (
                        <motion.div
                          key={key}
                          className="rounded-2xl border border-border bg-muted/40 p-5"
                          initial={{ opacity: 0, y: 12 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.4, delay: i * 0.05 }}
                          viewport={{ once: true }}
                        >
                          <h3 className="font-body flex items-center gap-2 text-base font-semibold text-foreground">
                            <span aria-hidden>{FEATURE_EMOJIS[key]}</span>
                            {t(`landing.features.${key}.title`)}
                          </h3>
                          <p className="font-body mt-2 text-sm text-muted-foreground">
                            {t(`landing.features.${key}.desc`)}
                          </p>
                        </motion.div>
                      ))}
                    </div>
                    <div>
                      <Button
                        asChild
                        className="font-body rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 border-0"
                      >
                        <Link href="/solutions/field-sales">
                          {t('landing.viewMoreServices')}
                        </Link>
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </MotionSection>

            {/* Spotlight */}
            <MotionSection
              className="flex min-h-screen flex-col justify-center bg-muted/40 py-16 md:py-24"
              direction="up"
            >
              <div className="container mx-auto px-4 md:px-6">
                <div className="mb-12 max-w-2xl">
                  <h2 className="font-body text-2xl font-semibold tracking-tight text-foreground sm:text-3xl md:text-4xl">
                    {t('landing.spotlightTitle')}{' '}
                    <span className="font-serif italic font-normal">
                      {t('landing.spotlightTitleItalic')}
                    </span>
                  </h2>
                </div>
                <div className="grid items-center gap-10 lg:grid-cols-2">
                  <div className="flex flex-col gap-8">
                    {OPS_BLOCKS.map((block, i) => (
                      <motion.div
                        key={block}
                        className="flex gap-4"
                        initial={{ opacity: 0, x: -12 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.45, delay: i * 0.08 }}
                        viewport={{ once: true }}
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground">
                          {i + 1}
                        </div>
                        <div>
                          <h3 className="font-body text-lg font-semibold text-foreground">
                            {t(`landing.ops.${block}.title`)}
                          </h3>
                          <p className="font-body mt-1 text-sm text-muted-foreground">
                            {t(`landing.ops.${block}.body`)}
                          </p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                  <motion.div
                    className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-muted"
                    initial={{ opacity: 0, x: 16 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.6 }}
                    viewport={{ once: true }}
                  >
                    <Image
                      src={LANDING_IMAGES.spotlightTeam}
                      fill
                      alt={t('landing.imageAlt.spotlight')}
                      className="object-cover"
                      sizes="(max-width: 1024px) 100vw, 50vw"
                    />
                  </motion.div>
                </div>
              </div>
            </MotionSection>

            {/* Pricing — wider cards, more options */}
            <MotionSection
              className="flex min-h-screen flex-col justify-center bg-background py-16 md:py-24"
              direction="up"
              id="pricing"
            >
              <div className="container mx-auto px-4 md:px-6">
                <div className="mx-auto mb-12 max-w-2xl text-center">
                  <h2 className="font-body text-2xl font-semibold tracking-tight text-foreground sm:text-3xl md:text-4xl">
                    {t('landing.pricingTitle')}{' '}
                    <span className="font-serif italic font-normal">
                      {t('landing.pricingTitleItalic')}
                    </span>
                  </h2>
                  <p className="font-body mt-3 text-sm text-muted-foreground">
                    {t('landing.pricingBody')}
                  </p>
                </div>
                <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-3 md:gap-8">
                  {PRICING_TIERS.map((tier, i) => {
                    const features = t(`landing.pricing.${tier.key}.features`, {
                      returnObjects: true,
                    }) as string[];
                    const featureList = Array.isArray(features) ? features : [];

                    return (
                      <motion.div
                        key={tier.key}
                        className={`flex flex-col rounded-2xl border p-6 md:p-8 ${
                          tier.featured
                            ? 'border-sky-400/50 bg-card shadow-[0_0_48px_-8px_rgba(56,189,248,0.28)] ring-1 ring-sky-300/40 dark:border-sky-500/40 dark:shadow-[0_0_48px_-8px_rgba(56,189,248,0.18)] dark:ring-sky-500/20'
                            : 'border-border bg-muted/40'
                        }`}
                        initial={{ opacity: 0, y: 16 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, delay: i * 0.08 }}
                        viewport={{ once: true }}
                      >
                        <h3 className="font-body text-lg font-semibold text-foreground">
                          {t(`landing.pricing.${tier.key}.name`)}
                        </h3>
                        <p className="font-body mt-3 text-3xl font-semibold text-foreground">
                          {t(`landing.pricing.${tier.key}.price`)}
                        </p>
                        <p className="font-body text-xs text-muted-foreground">
                          {t(`landing.pricing.${tier.key}.period`)}
                        </p>
                        <ul className="mt-6 flex flex-1 flex-col gap-3">
                          {featureList.map((feature) => (
                            <li
                              key={feature}
                              className="font-body flex items-start gap-2 text-sm text-foreground/80"
                            >
                              <CheckIcon
                                size={16}
                                className="mt-0.5 shrink-0 text-sky-500"
                              />
                              {feature}
                            </li>
                          ))}
                        </ul>
                        <Button
                          asChild
                          className="font-body mt-8 w-full rounded-xl border-0 bg-primary text-primary-foreground hover:bg-primary/90"
                        >
                          {tier.external ? (
                            <Link
                              href={tier.href}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {t('landing.pricingCta')}
                            </Link>
                          ) : (
                            <Link href={tier.href}>{t('landing.pricingCta')}</Link>
                          )}
                        </Button>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            </MotionSection>

            {/* Testimonials */}
            <MotionSection
              className="flex min-h-screen flex-col justify-center bg-muted/40 py-16 md:py-24"
              direction="up"
            >
              <div className="container mx-auto px-4 md:px-6">
                <div className="mx-auto mb-12 max-w-2xl text-center">
                  <h2 className="font-body text-2xl font-semibold tracking-tight text-foreground sm:text-3xl md:text-4xl">
                    {t('landing.testimonialsTitle')}{' '}
                    <span className="font-serif italic font-normal">
                      {t('landing.testimonialsTitleItalic')}
                    </span>
                  </h2>
                </div>
                <div className="grid gap-6 md:grid-cols-3">
                  {TESTIMONIAL_KEYS.map((key, i) => (
                    <motion.blockquote
                      key={key}
                      className="flex flex-col rounded-2xl border border-border bg-card p-6 shadow-sm"
                      initial={{ opacity: 0, y: 12 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, delay: i * 0.06 }}
                      viewport={{ once: true }}
                    >
                      <p className="font-body flex-1 text-sm leading-relaxed text-muted-foreground">
                        “{t(`landing.testimonials.${key}.quote`)}”
                      </p>
                      <footer className="mt-6 flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-slate-300 to-slate-400 text-xs font-semibold text-slate-800 dark:from-slate-600 dark:to-slate-500 dark:text-slate-100">
                          {t(`landing.testimonials.${key}.name`).slice(0, 2)}
                        </div>
                        <div>
                          <cite className="font-body not-italic text-sm font-semibold text-foreground">
                            {t(`landing.testimonials.${key}.name`)}
                          </cite>
                          <p className="font-body text-xs text-muted-foreground">
                            {t(`landing.testimonials.${key}.role`)}
                          </p>
                        </div>
                      </footer>
                    </motion.blockquote>
                  ))}
                </div>
              </div>
            </MotionSection>

            <LandingFaqSection />

            {/* App download CTA */}
            <MotionSection
              className="flex min-h-screen flex-col justify-center bg-background py-16 md:py-24"
              direction="up"
            >
              <div className="container mx-auto px-4 md:px-6">
                <div className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-muted/80 via-muted/40 to-background px-6 py-14 text-center dark:from-muted/50 dark:via-muted/20 dark:to-background md:px-12 md:py-20">
                  <div className="relative">
                    <h2 className="font-body text-2xl font-semibold tracking-tight text-foreground sm:text-3xl md:text-4xl">
                      {t('landing.ctaTitle')}{' '}
                      <span className="font-serif italic font-normal">
                        {t('landing.ctaTitleItalic')}
                      </span>
                    </h2>
                    <p className="font-body mx-auto mt-3 max-w-xl text-sm text-muted-foreground">
                      {t('landing.ctaBody')}
                    </p>
                    <LandingAppStoreButtons className="mt-8" size="lg" />
                    <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                      <Button
                        asChild
                        className="font-body rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 border-0"
                      >
                        <Link href="/sign-up">{t('landing.getStarted')}</Link>
                      </Button>
                      <Button
                        asChild
                        variant="outline"
                        className="font-body rounded-xl border-border bg-card/80 text-foreground hover:bg-muted"
                      >
                        <Link href="/sign-in">{t('landing.myAccount')}</Link>
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </MotionSection>

            <LandingSiteFooter />
          </main>

          <ScrollToTop />
        </div>
      </div>
    </PageTransition>
  );
}
