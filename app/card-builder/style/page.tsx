import { auth } from '@clerk/nextjs/server';
import { redirectToSignIn } from '@/lib/auth-redirect';
import { buildPageMetadata } from '@/lib/seo';
import { CardStyleContent } from './card-style-content';

export const dynamic = 'force-dynamic';

export const metadata = buildPageMetadata({
  segmentTitle: 'Organisation card style',
  description: 'Default colours and layout for new digital cards.',
  path: '/card-builder/style',
});

export default async function CardStylePage() {
  const { userId } = await auth();
  if (!userId) redirectToSignIn('/card-builder/style');
  return <CardStyleContent />;
}
