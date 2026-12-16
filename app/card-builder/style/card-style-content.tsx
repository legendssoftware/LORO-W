'use client';

import { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation('screens');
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

  if (style.isLoading || !draft) return <p className="p-6 text-sm text-muted-foreground">{t('pages.cardBuilder.style.loading')}</p>;
  if (style.isError) return <p className="p-6 text-sm text-destructive">{t('pages.cardBuilder.style.loadFailed')}</p>;

  return (
    <main className="mx-auto w-full max-w-xl space-y-4 px-4 py-6">
      <h1 className="text-2xl font-semibold">{t('pages.cardBuilder.style.title')}</h1>
      <p className="text-sm text-muted-foreground">
        {t('pages.cardBuilder.style.description')}
      </p>
      {!canEdit ? <p className="text-sm">{t('pages.cardBuilder.style.ownersOnly')}</p> : null}
      <div className="flex flex-wrap gap-2">
        {CARD_LAYOUTS.map((layout) => (
          <Button
            key={layout}
            type="button"
            variant={draft.layout === layout ? 'default' : 'outline'}
            disabled={!canEdit}
            onClick={() => setDraft({ ...draft, layout })}
          >
            {t(`pages.cardBuilder.templates.${layout}.name`, { defaultValue: layout })}
          </Button>
        ))}
      </div>
      {(
        [
          ['primaryColor', 'primary'],
          ['secondaryColor', 'secondary'],
          ['accentColor', 'accent'],
          ['backgroundColor', 'background'],
          ['textColor', 'text'],
        ] as const
      ).map(([key, labelKey]) => (
        <div key={key} className="flex items-center gap-3">
          <Label className="w-28" htmlFor={`style-${key}`}>{t(`pages.cardBuilder.style.${labelKey}`)}</Label>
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
            void mutations.saveStyle.mutateAsync(draft).then(() => toast.success(t('pages.cardBuilder.style.saved')))
          }
        >
          {t('pages.cardBuilder.style.save')}
        </Button>
      ) : null}
    </main>
  );
}
