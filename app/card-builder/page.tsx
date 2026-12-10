import { auth } from '@clerk/nextjs/server';
import { redirectToSignIn } from '@/lib/auth-redirect';
import { buildPageMetadata } from '@/lib/seo';
import { CardBuilderContent } from './card-builder-content';

export const dynamic = 'force-dynamic';

export const metadata = buildPageMetadata({
  segmentTitle: 'Card Builder',
  description: 'Design, publish, and share your digital business card.',
  path: '/card-builder',
});

export default async function CardBuilderPage({
  searchParams,
}: {
  searchParams: Promise<{ uid?: string }>;
}) {
  const { userId } = await auth();
  if (!userId) redirectToSignIn('/card-builder');
  const params = await searchParams;
  const uid = params.uid ? Number(params.uid) : null;
  return <CardBuilderContent uid={Number.isFinite(uid) ? uid : null} />;
}
