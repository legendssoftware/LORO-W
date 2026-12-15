'use client';

import { CardEditor } from '@/components/card-builder/card-editor';

/** Fills the app shell so the three builder panels scroll on their own. */
export function CardBuilderContent({ uid }: { uid: number | null }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <CardEditor uid={uid} />
    </div>
  );
}
