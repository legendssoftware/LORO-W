import { auth } from '@clerk/nextjs/server';
import { redirectToSignIn } from '@/lib/auth-redirect';
import { buildPageMetadata, PAGE_COPY } from '@/lib/seo';
import { BannersContent } from './banners-content';

export const dynamic = 'force-dynamic';

export const metadata = buildPageMetadata({
  segmentTitle: PAGE_COPY.banners.title,
  description: PAGE_COPY.banners.description,
  path: '/banners',
});

export default async function BannersPage() {
  const { userId } = await auth();
  if (!userId) redirectToSignIn('/banners');

  return <BannersContent />;
}
