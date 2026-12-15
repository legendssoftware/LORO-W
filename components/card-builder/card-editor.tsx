'use client';

import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { Eye, LayoutTemplate, Monitor, Redo2, Settings2, Share2, Smartphone, Undo2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CardPreview } from '@/components/card-builder/card-preview';
import { EditorPanel } from '@/components/card-builder/editor-panel';
import { TemplatePanel } from '@/components/card-builder/template-panel';
import { designForTemplate } from '@/components/card-builder/card-templates';
import { useCard, useCardMutations, useMyCard } from '@/api/hooks/use-card-builder';
import type { DigitalCardView } from '@/api/types/card-builder';
import { cn } from '@/lib/utils';

function cloneCard(card: DigitalCardView): DigitalCardView {
  return JSON.parse(JSON.stringify(card)) as DigitalCardView;
}

interface CardEditorProps {
  uid?: number | null;
}

type WorkspaceMode = 'edit' | 'preview' | 'templates';

/**
 * Three-column builder, matching CardCraft:
 * editor on the left, live preview in the centre, templates on the right.
 * Below the `lg` breakpoint the same three surfaces switch with tabs.
 */
export function CardEditor({ uid = null }: CardEditorProps) {
  const mine = useMyCard();
  const selected = useCard(uid);
  const source = uid == null ? mine : selected;
  const mutations = useCardMutations();
  const [draft, setDraft] = useState<DigitalCardView | null>(null);
  const [syncedKey, setSyncedKey] = useState<string | null>(null);
  const [history, setHistory] = useState<DigitalCardView[]>([]);
  const [future, setFuture] = useState<DigitalCardView[]>([]);
  const [section, setSection] = useState('Personal information');
  const [device, setDevice] = useState<'mobile' | 'desktop'>('mobile');
  const [mode, setMode] = useState<WorkspaceMode>('preview');
  const serverCard = source.data;
  const serverKey = serverCard
    ? `${serverCard.uid}:${serverCard.updatedAt}:${serverCard.assets.profile ?? ''}:${serverCard.assets.companyLogo ?? ''}:${serverCard.assets.background ?? ''}`
    : null;

  // Replace the working copy when the server card changes (load, save, upload).
  if (serverCard && serverKey !== syncedKey) {
    setSyncedKey(serverKey);
    setDraft(cloneCard(serverCard));
    setHistory([]);
    setFuture([]);
  }

  const update = (recipe: (current: DigitalCardView) => void) => {
    if (!draft) return;
    const previous = cloneCard(draft);
    const next = cloneCard(draft);
    recipe(next);
    setHistory((items) => [...items.slice(-39), previous]);
    setFuture([]);
    setDraft(next);
  };

  const undo = () => {
    const previous = history[history.length - 1];
    if (!previous || !draft) return;
    setFuture((items) => [...items, cloneCard(draft)]);
    setHistory((items) => items.slice(0, -1));
    setDraft(previous);
  };

  const redo = () => {
    const next = future[future.length - 1];
    if (!next || !draft) return;
    setHistory((items) => [...items, cloneCard(draft)]);
    setFuture((items) => items.slice(0, -1));
    setDraft(next);
  };

  if (source.isError && !draft) {
    return <p className="p-6 text-sm text-destructive">Could not load this card.</p>;
  }
  if (!draft) {
    return <p className="p-6 text-sm text-muted-foreground">Loading your card…</p>;
  }

  const persist = async (quiet = false) => {
    const saved = await mutations.save.mutateAsync({
      uid: draft.uid,
      body: {
        name: draft.name,
        design: draft.design,
        fields: draft.fields.map(({ fieldType, label, value, isVisible }) => ({ fieldType, label, value, isVisible })),
        links: draft.links.map(({ platform, label, url }) => ({ platform, label, url })),
        extras: draft.extras,
      },
    });
    setDraft(cloneCard(saved));
    if (!quiet) toast.success('Card saved');
    return saved;
  };

  const togglePublish = async () => {
    const nextPublished = !draft.isPublished;
    await persist(true);
    const saved = await mutations.publish.mutateAsync({ uid: draft.uid, isPublished: nextPublished });
    setDraft(cloneCard(saved));
    toast.success(saved.isPublished ? 'Card published' : 'Card unpublished');
  };

  const share = async () => {
    if (!draft.isPublished) {
      toast.error('Publish the card before sharing it');
      return;
    }
    if (navigator.share) {
      await navigator.share({ title: draft.name, url: draft.publicUrl });
      return;
    }
    await navigator.clipboard.writeText(draft.publicUrl);
    toast.success('Link copied');
  };

  const upload = (kind: 'profile' | 'company_logo' | 'background', file: File) => {
    void mutations.upload.mutateAsync({ uid: draft.uid, kind, file }).then((saved) => {
      setDraft(cloneCard(saved));
      toast.success('Image saved');
    });
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border px-3 py-2">
        <Button type="button" variant="outline" size="icon-sm" aria-label="Undo" onClick={undo} disabled={history.length === 0}>
          <Undo2 size={16} />
        </Button>
        <Button type="button" variant="outline" size="icon-sm" aria-label="Redo" onClick={redo} disabled={future.length === 0}>
          <Redo2 size={16} />
        </Button>
        <Button type="button" size="sm" onClick={() => void persist()} disabled={mutations.save.isPending}>
          {mutations.save.isPending ? 'Saving…' : 'Save'}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={mutations.save.isPending || mutations.publish.isPending}
          onClick={() => void togglePublish()}
        >
          {draft.isPublished ? 'Unpublish' : 'Publish'}
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => void share()}>
          <Share2 size={15} /> Share
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() =>
            void mutations.resetStyle.mutateAsync(draft.uid).then((saved) => {
              setDraft(cloneCard(saved));
              toast.success('Organisation style applied');
            })
          }
        >
          Reset to organisation style
        </Button>
        <Link href="/card-builder/cards" className="text-sm text-primary underline-offset-4 hover:underline">
          All cards
        </Link>
        <Link href="/card-builder/style" className="text-sm text-primary underline-offset-4 hover:underline">
          Organisation style
        </Link>
      </div>

      <div className="flex shrink-0 border-b border-border lg:hidden">
        {(
          [
            ['preview', 'Preview', Eye],
            ['edit', 'Edit details', Settings2],
            ['templates', 'Templates', LayoutTemplate],
          ] as const
        ).map(([value, label, Icon]) => (
          <button
            key={value}
            type="button"
            className={cn(
              'flex flex-1 items-center justify-center gap-1.5 border-b-2 border-transparent px-2 py-3 text-xs font-medium text-muted-foreground',
              mode === value && 'border-primary text-foreground',
            )}
            onClick={() => setMode(value)}
          >
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      <div className="flex min-h-0 flex-1">
        <div className={cn('min-h-0 min-w-0', mode === 'edit' ? 'flex flex-1' : 'hidden', 'lg:flex lg:flex-none')}>
          <EditorPanel card={draft} section={section} setSection={setSection} update={update} onUpload={upload} />
        </div>

        <section
          className={cn(
            'min-h-0 min-w-[36rem] flex-1 flex-col bg-muted',
            mode === 'preview' ? 'flex' : 'hidden lg:flex',
          )}
          aria-label="Live card preview"
        >
          <div className="flex items-start justify-between px-6 pt-6">
            <div>
              <p className="text-[10px] font-semibold tracking-[0.12em] text-muted-foreground">
                MY CARDS <span className="px-1">/</span> <strong className="text-foreground/70">MY DIGITAL CARD</strong>
              </p>
              <h2 className="mt-3 flex items-center gap-2 text-xl font-semibold tracking-tight">
                Live preview
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-primary">
                  <span className="size-1.5 rounded-full bg-primary" /> LIVE
                </span>
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">Your card, just as the world will see it.</p>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-center gap-2 text-[11px] font-medium text-muted-foreground">
            <div className="flex rounded-md bg-background p-0.5">
              <button
                type="button"
                className={cn('rounded p-1.5', device === 'mobile' ? 'bg-card text-foreground' : 'text-muted-foreground')}
                aria-label="Mobile preview"
                aria-pressed={device === 'mobile'}
                onClick={() => setDevice('mobile')}
              >
                <Smartphone size={16} />
              </button>
              <button
                type="button"
                className={cn('rounded p-1.5', device === 'desktop' ? 'bg-card text-foreground' : 'text-muted-foreground')}
                aria-label="Desktop preview"
                aria-pressed={device === 'desktop'}
                onClick={() => setDevice('desktop')}
              >
                <Monitor size={16} />
              </button>
            </div>
            <span className="h-4 w-px bg-border" />
            <span>{device === 'mobile' ? 'Mobile view' : 'Desktop view'}</span>
          </div>
          <div className="flex min-h-0 flex-1 items-start justify-center overflow-auto px-6 py-6">
            <CardPreview card={draft} device={device} shareUrl={draft.publicUrl} />
          </div>
          <div className="flex h-12 shrink-0 items-center justify-between border-t border-border px-6 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-primary" /> Changes appear in real time
            </span>
          </div>
        </section>

        <div className={cn('min-h-0 min-w-0', mode === 'templates' ? 'flex flex-1' : 'hidden', 'lg:flex lg:flex-none')}>
          <TemplatePanel
            selected={draft.design.layout}
            onSelect={(layout) => {
              update((card) => { card.design = designForTemplate(layout, card.design); });
              if (window.innerWidth < 1024) setMode('preview');
            }}
          />
        </div>
      </div>
    </div>
  );
}
