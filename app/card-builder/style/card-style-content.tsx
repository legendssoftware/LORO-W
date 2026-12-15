'use client';

import { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { useSessionSync } from '@/api/hooks/use-session-sync';
import { useCardMutations, useCardStyle } from '@/api/hooks/use-card-builder';
import { CARD_LAYOUTS, type CardDesign } from '@/api/types/card-builder';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

function isOrgEditor(accessLevel: unknown): boolean {
  const level = typeof accessLevel === 'string' ? accessLevel.toLowerCase() : '';
  return level === 'admin' || level === 'owner';
}

export function CardStyleContent() {
  const { backendUserData } = useSessionSync();
  const style = useCardStyle();
  const mutations = useCardMutations();
  const [draft, setDraft] = useState<CardDesign | null>(null);
  const canEdit = isOrgEditor((backendUserData as { accessLevel?: string } | null)?.accessLevel);

  useEffect(() => {
    if (style.data) {
      const { uid: _uid, organisationUid: _org, ...design } = style.data;
      setDraft(design);
    }
  }, [style.data]);

  if (style.isLoading || !draft) return <p className="p-6 text-sm text-muted-foreground">Loading organisation style…</p>;
  if (style.isError) return <p className="p-6 text-sm text-destructive">Could not load the organisation style.</p>;

  return (
    <main className="mx-auto w-full max-w-xl space-y-4 px-4 py-6">
      <h1 className="text-2xl font-semibold">Organisation card style</h1>
      <p className="text-sm text-muted-foreground">
        New personal and custom cards start from this style. Existing cards stay as they are until someone resets them.
      </p>
      {!canEdit ? <p className="text-sm">Only owners and admins can change the organisation style.</p> : null}
      <div className="flex flex-wrap gap-2">
        {CARD_LAYOUTS.map((layout) => (
          <Button
            key={layout}
            type="button"
            variant={draft.layout === layout ? 'default' : 'outline'}
            disabled={!canEdit}
            onClick={() => setDraft({ ...draft, layout })}
          >
            {layout}
          </Button>
        ))}
      </div>
      {(
        [
          ['primaryColor', 'Primary'],
          ['secondaryColor', 'Secondary'],
          ['accentColor', 'Accent'],
          ['backgroundColor', 'Background'],
          ['textColor', 'Text'],
        ] as const
      ).map(([key, label]) => (
        <div key={key} className="flex items-center gap-3">
          <Label className="w-28" htmlFor={`style-${key}`}>{label}</Label>
          <Input
            id={`style-${key}`}
            type="color"
            className="h-9 w-16 p-1"
            disabled={!canEdit}
            value={draft[key]}
            onChange={(event) => setDraft({ ...draft, [key]: event.target.value })}
          />
        </div>
      ))}
      {canEdit ? (
        <Button
          type="button"
          onClick={() =>
            void mutations.saveStyle.mutateAsync(draft).then(() => toast.success('Organisation style saved'))
          }
        >
          Save style
        </Button>
      ) : null}
    </main>
  );
}
