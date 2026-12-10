'use client';

import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCardMutations, useCards } from '@/api/hooks/use-card-builder';

export function CardsListContent() {
  const cards = useCards();
  const mutations = useCardMutations();
  const [name, setName] = useState('');

  if (cards.isLoading) return <p className="p-6 text-sm text-muted-foreground">Loading cards…</p>;
  if (cards.isError) return <p className="p-6 text-sm text-destructive">Could not load cards.</p>;

  const rows = cards.data ?? [];

  return (
    <main className="mx-auto w-full max-w-4xl space-y-4 px-4 py-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Digital cards</h1>
        <Link href="/card-builder" className="text-sm text-primary underline-offset-4 hover:underline">
          My card
        </Link>
      </div>
      {rows.length === 0 ? <p className="text-sm text-muted-foreground">No cards yet.</p> : null}
      <ul className="space-y-3">
        {rows.map((card) => (
          <li key={card.uid} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-4">
            <div>
              <p className="font-medium">{card.name}</p>
              <p className="text-sm text-muted-foreground">
                {card.kind === 'PERSONAL' ? 'Personal' : 'Custom'} · {card.isPublished ? 'Published' : 'Draft'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" asChild>
                <Link href={card.kind === 'PERSONAL' ? '/card-builder' : `/card-builder?uid=${card.uid}`}>Open</Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  if (!card.isPublished) {
                    toast.error('Publish the card before copying the link');
                    return;
                  }
                  void navigator.clipboard.writeText(card.publicUrl);
                  toast.success('Link copied');
                }}
              >
                Copy link
              </Button>
              <Button type="button" variant="outline" onClick={() => void mutations.duplicate.mutateAsync(card.uid)}>
                Duplicate
              </Button>
              {card.kind !== 'PERSONAL' ? (
                <Button type="button" variant="ghost" onClick={() => void mutations.remove.mutateAsync(card.uid)}>
                  Delete
                </Button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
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
    </main>
  );
}
