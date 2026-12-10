import localFont from 'next/font/local';
import { auth } from '@clerk/nextjs/server';
import { LandingPage } from '@/components/landing-page';
import { RestoreLastRoute } from '@/components/restore-last-route';
import { LandingHeroSeo } from '@/components/landing-hero-seo';
import {
  buildLandingJsonLd,
  buildPageMetadata,
  PAGE_COPY,
  safeJsonLd,
  siteName,
} from '@/lib/seo';

/** Landing italic serif — same Lora files as marketing layout. */
const lora = localFont({
  src: [
    {
      path: './fonts/lora-latin-var.woff2',
      weight: '400 700',
      style: 'normal',
    },
    {
      path: './fonts/lora-latin-italic-var.woff2',
      weight: '400 700',
      style: 'italic',
    },
  ],
  variable: '--font-lora',
  display: 'swap',
});

const homeMeta = buildPageMetadata({
  segmentTitle: PAGE_COPY.home.title,
  description: PAGE_COPY.home.description,
  path: '/',
  indexable: true,
});

export const metadata = {
  ...homeMeta,
  title: { absolute: `${PAGE_COPY.home.title} | ${siteName}` },
};

const landingJsonLd = buildLandingJsonLd(PAGE_COPY.home.description);

export default async function Home() {
  const { userId } = await auth();

  if (userId) {
    return <RestoreLastRoute />;
  }

  return (
    <div className={lora.variable}>
      <LandingHeroSeo />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(landingJsonLd) }}
      />
      <LandingPage />
    </div>
  );
}
