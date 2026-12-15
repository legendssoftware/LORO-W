import { auth } from '@clerk/nextjs/server';
import { redirectToSignIn } from '@/lib/auth-redirect';
import { buildPageMetadata } from '@/lib/seo';
import { CardsListContent } from './cards-list-content';

export const dynamic = 'force-dynamic';

export const metadata = buildPageMetadata({
  segmentTitle: 'Digital cards',
  description: 'Your personal card and additional cards for your organisation.',
  path: '/card-builder/cards',
});

export default async function CardsListPage() {
  const { userId } = await auth();
  if (!userId) redirectToSignIn('/card-builder/cards');
  return <CardsListContent />;
}
