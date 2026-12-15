import { auth } from '@clerk/nextjs/server';
import { redirectToSignIn } from '@/lib/auth-redirect';
import { buildPageMetadata } from '@/lib/seo';
import { CameraDetailContent } from './camera-detail-content';

export const dynamic = 'force-dynamic';

type PageProps = {
  params: Promise<{ viewCameraId: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { viewCameraId } = await params;
  return buildPageMetadata({
    segmentTitle: 'Camera',
    description: 'VieW camera detail — live and HD streams, enrollment.',
    path: `/iot/cameras/${encodeURIComponent(viewCameraId)}`,
  });
}

export default async function CameraDetailPage({ params }: PageProps) {
  const { viewCameraId } = await params;
  const { userId } = await auth();
  if (!userId) {
    redirectToSignIn(`/iot/cameras/${encodeURIComponent(viewCameraId)}`);
  }

  return <CameraDetailContent viewCameraId={decodeURIComponent(viewCameraId)} />;
}
