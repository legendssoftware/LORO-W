'use client';

import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { Copy, FolderOpen, Share2, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Button } from '@/components/ui/button';
import { CompactMobileLabel, COMPACT_MOBILE_ICON_CLASS } from '@/lib/compact-mobile-action';
import { Input } from '@/components/ui/input';
import { CardPreview } from '@/components/card-builder/card-preview';
import { useCardMutations, useCards } from '@/api/hooks/use-card-builder';
import type { DigitalCardView } from '@/api/types/card-builder';

async function shareCard(card: DigitalCardView, t: TFunction) {
  if (!card.isPublished) {
    toast.error(t('pages.cardBuilder.messages.publishFirst'));
    return;
  }
  if (navigator.share) {
    await navigator.share({ title: card.name, url: card.publicUrl });
    return;
  }
  await navigator.clipboard.writeText(card.publicUrl);
  toast.success(t('pages.cardBuilder.messages.linkCopied'));
}

function CardActions({ card }: { card: DigitalCardView }) {
  const { t } = useTranslation('screens');
  const mutations = useCardMutations();
  const editorHref = card.kind === 'PERSONAL' ? '/card-builder' : `/card-builder?uid=${card.uid}`;

  return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="outline" asChild compactMobile aria-label={t('pages.cardBuilder.list.open')}>
        <Link href={editorHref}>
          <FolderOpen className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
          <CompactMobileLabel>{t('pages.cardBuilder.list.open')}</CompactMobileLabel>
        </Link>
      </Button>
      <Button
        type="button"
        variant="outline"
        compactMobile
        onClick={() => void shareCard(card, t)}
        aria-label={t('pages.cardBuilder.list.share')}
      >
        <Share2 className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
        <CompactMobileLabel>{t('pages.cardBuilder.list.share')}</CompactMobileLabel>
      </Button>
      {!card.isPublished ? (
        <Button
          type="button"
          variant="outline"
          compactMobile
          onClick={() => void mutations.duplicate.mutateAsync(card.uid)}
          aria-label={t('pages.cardBuilder.list.duplicate')}
        >
          <Copy className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
          <CompactMobileLabel>{t('pages.cardBuilder.list.duplicate')}</CompactMobileLabel>
        </Button>
      ) : null}
      {card.kind !== 'PERSONAL' ? (
        <Button
          type="button"
          variant="ghost"
          compactMobile
          onClick={() => void mutations.remove.mutateAsync(card.uid)}
          aria-label={t('pages.cardBuilder.list.delete')}
        >
          <Trash2 className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
          <CompactMobileLabel>{t('pages.cardBuilder.list.delete')}</CompactMobileLabel>
        </Button>
      ) : null}
    </div>
  );
}

export function CardsListContent() {
  const { t } = useTranslation('screens');
  const cards = useCards();
  const mutations = useCardMutations();
  const [name, setName] = useState('');

  if (cards.isLoading) return <p className="p-6 text-sm text-muted-foreground">{t('pages.cardBuilder.list.loading')}</p>;
  if (cards.isError) return <p className="p-6 text-sm text-destructive">{t('pages.cardBuilder.list.loadFailed')}</p>;

  const rows = cards.data ?? [];
  const published = rows.filter((card) => card.isPublished);
  const drafts = rows.filter((card) => !card.isPublished);

  return (
    <main className="mx-auto w-full max-w-6xl space-y-8 px-4 py-6">
      <div data-tour="cards-list-page-header" className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{t('pages.cardBuilder.list.title')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('pages.cardBuilder.list.subtitle')}</p>
        </div>
        <Link href="/card-builder" className="text-sm text-primary underline-offset-4 hover:underline">
          {t('pages.cardBuilder.list.myCard')}
        </Link>
      </div>

      <form
        data-tour="cards-list-create"
        className="flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const trimmed = name.trim();
          if (!trimmed) return;
          void mutations.create.mutateAsync(trimmed).then(() => setName(''));
        }}
      >
        <Input
          aria-label={t('pages.cardBuilder.list.newCardName')}
          placeholder={t('pages.cardBuilder.list.newCardName')}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <Button type="submit">{t('pages.cardBuilder.list.create')}</Button>
      </form>

      <div data-tour="cards-list-content" className="space-y-8">
        {rows.length === 0 ? <p className="text-sm text-muted-foreground">{t('pages.cardBuilder.list.empty')}</p> : null}

        {published.length > 0 ? (
          <section className="space-y-4">
            <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">{t('pages.cardBuilder.list.published')}</h2>
            <ul className="grid gap-6 [grid-template-columns:repeat(auto-fit,minmax(min(100%,34rem),1fr))]">
              {published.map((card) => (
                <li key={card.uid} className="flex flex-col gap-4 rounded-xl border border-border bg-muted/40 p-4">
                  <div className="flex justify-center overflow-auto py-2">
                    <CardPreview card={card} device="mobile" spacious shareUrl={card.publicUrl} />
                  </div>
                  <div className="space-y-3 border-t border-border pt-3">
                    <div>
                      <p className="font-medium">{card.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {t('pages.cardBuilder.list.kindPublished', {
                        kind: card.kind === 'PERSONAL' ? t('pages.cardBuilder.list.kindPersonal') : t('pages.cardBuilder.list.kindCustom'),
                      })}
                      </p>
                    </div>
                    <CardActions card={card} />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {drafts.length > 0 ? (
          <section className="space-y-3">
            <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">{t('pages.cardBuilder.list.drafts')}</h2>
            <ul className="space-y-3">
              {drafts.map((card) => (
                <li
                  key={card.uid}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-4"
                >
                  <div>
                    <p className="font-medium">{card.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {t('pages.cardBuilder.list.kindDraft', {
                      kind: card.kind === 'PERSONAL' ? t('pages.cardBuilder.list.kindPersonal') : t('pages.cardBuilder.list.kindCustom'),
                    })}
                    </p>
                  </div>
                  <CardActions card={card} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </main>
  );
}
