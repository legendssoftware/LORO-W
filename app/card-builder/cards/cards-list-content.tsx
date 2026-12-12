'use client';

import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { FolderOpen, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CardPreview } from '@/components/card-builder/card-preview';
import { useCardMutations, useCards } from '@/api/hooks/use-card-builder';
import type { DigitalCardView } from '@/api/types/card-builder';

async function shareCard(card: DigitalCardView) {
  if (!card.isPublished) {
    toast.error('Publish the card before sharing it');
    return;
  }
  if (navigator.share) {
    await navigator.share({ title: card.name, url: card.publicUrl });
    return;
  }
  await navigator.clipboard.writeText(card.publicUrl);
  toast.success('Link copied');
}

function CardActions({ card }: { card: DigitalCardView }) {
  const mutations = useCardMutations();
  const editorHref = card.kind === 'PERSONAL' ? '/card-builder' : `/card-builder?uid=${card.uid}`;

  return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="outline" asChild>
        <Link href={editorHref}>
          <FolderOpen size={15} /> Open
        </Link>
      </Button>
      <Button type="button" variant="outline" onClick={() => void shareCard(card)}>
        <Share2 size={15} /> Share
      </Button>
      {!card.isPublished ? (
        <Button type="button" variant="outline" onClick={() => void mutations.duplicate.mutateAsync(card.uid)}>
          Duplicate
        </Button>
      ) : null}
      {card.kind !== 'PERSONAL' ? (
        <Button type="button" variant="ghost" onClick={() => void mutations.remove.mutateAsync(card.uid)}>
          Delete
        </Button>
      ) : null}
    </div>
  );
}

export function CardsListContent() {
  const cards = useCards();
  const mutations = useCardMutations();
  const [name, setName] = useState('');

  if (cards.isLoading) return <p className="p-6 text-sm text-muted-foreground">Loading cards…</p>;
  if (cards.isError) return <p className="p-6 text-sm text-destructive">Could not load cards.</p>;

  const rows = cards.data ?? [];
  const published = rows.filter((card) => card.isPublished);
  const drafts = rows.filter((card) => !card.isPublished);

  return (
    <main className="mx-auto w-full max-w-6xl space-y-8 px-4 py-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Digital cards</h1>
          <p className="mt-1 text-sm text-muted-foreground">Published cards appear as visitors will see them.</p>
        </div>
        <Link href="/card-builder" className="text-sm text-primary underline-offset-4 hover:underline">
          My card
        </Link>
      </div>

      <form
        className="flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const trimmed = name.trim();
          if (!trimmed) return;
          void mutations.create.mutateAsync(trimmed).then(() => setName(''));
        }}
      >
        <Input
          aria-label="New card name"
          placeholder="New card name"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <Button type="submit">Create card</Button>
      </form>

      {rows.length === 0 ? <p className="text-sm text-muted-foreground">No cards yet.</p> : null}

      {published.length > 0 ? (
        <section className="space-y-4">
          <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">Published</h2>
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
                      {card.kind === 'PERSONAL' ? 'Personal' : 'Custom'} · Published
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
          <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">Drafts</h2>
          <ul className="space-y-3">
            {drafts.map((card) => (
              <li
                key={card.uid}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-4"
              >
                <div>
                  <p className="font-medium">{card.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {card.kind === 'PERSONAL' ? 'Personal' : 'Custom'} · Draft
                  </p>
                </div>
                <CardActions card={card} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
