import { buildPageMetadata } from '@/lib/seo';
import { PublicCardPage } from './public-card-page';

export const dynamic = 'force-dynamic';

export const metadata = buildPageMetadata({
  segmentTitle: 'Digital card',
  description: 'View a digital business card, save the contact, or share your details.',
  path: false,
  indexable: false,
});

export default async function PublicCardRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <PublicCardPage slug={slug} />;
}
