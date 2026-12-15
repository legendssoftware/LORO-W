import { auth } from '@clerk/nextjs/server';
import { redirectToSignIn } from '@/lib/auth-redirect';
import { buildPageMetadata } from '@/lib/seo';
import { CamerasContent } from './cameras-content';

export const dynamic = 'force-dynamic';

export const metadata = buildPageMetadata({
  segmentTitle: 'Cameras',
  description:
    'VieW camera admin in LORO — display names, live and HD streams, branch mapping, and people enrollment.',
  path: '/iot/cameras',
});

export default async function IotCamerasPage() {
  const { userId } = await auth();
  if (!userId) redirectToSignIn('/iot/cameras');

  return <CamerasContent />;
}
