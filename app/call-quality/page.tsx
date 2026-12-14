import { auth } from '@clerk/nextjs/server';
import { redirectToSignIn } from '@/lib/auth-redirect';
import { buildPageMetadata, PAGE_COPY } from '@/lib/seo';
import { CallQualityContent } from './call-quality-content';

export const dynamic = 'force-dynamic';

export const metadata = buildPageMetadata({
  segmentTitle: PAGE_COPY.callQuality.title,
  description: PAGE_COPY.callQuality.description,
  path: '/call-quality',
});

export default async function CallQualityPage() {
  const { userId } = await auth();
  if (!userId) redirectToSignIn('/call-quality');

  return <CallQualityContent />;
}
