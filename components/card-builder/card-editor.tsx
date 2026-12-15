'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  LayoutTemplate,
  Monitor,
  Redo2,
  Settings2,
  Share2,
  Smartphone,
  Undo2,
} from 'lucide-react';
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

/** Serializable payload used for dirty checks and save requests. */
function cardSaveSignature(card: DigitalCardView): string {
  return JSON.stringify({
    name: card.name,
    design: card.design,
    fields: card.fields.map(({ fieldType, label, value, isVisible }) => ({
      fieldType,
      label,
      value,
      isVisible,
    })),
    links: card.links.map(({ platform, label, url }) => ({ platform, label, url })),
    extras: card.extras,
  });
}

function cardSaveBody(card: DigitalCardView) {
  return {
    name: card.name,
    design: card.design,
    fields: card.fields.map(({ fieldType, label, value, isVisible }) => ({
      fieldType,
      label,
      value,
      isVisible,
    })),
    links: card.links.map(({ platform, label, url }) => ({ platform, label, url })),
    extras: card.extras,
  };
}

/**
 * Scales the card down so the full preview fits the viewport.
 * Content uses max-content width so measuring never shrinks into a feedback loop.
 */
function PreviewFit({ children, watchKey }: { children: ReactNode; watchKey: string }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [natural, setNatural] = useState({ w: 0, h: 0 });

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const content = contentRef.current;
    if (!viewport || !content) return;

    function update() {
      if (!viewport || !content) return;
      const padX = 48;
      const padY = 56;
      const vw = Math.max(viewport.clientWidth - padX, 120);
      const vh = Math.max(viewport.clientHeight - padY, 120);
      const cw = content.offsetWidth;
      const ch = content.offsetHeight;
      if (cw < 40 || ch < 40) return;
      setNatural({ w: cw, h: ch });
      setScale(Math.min(1, vw / cw, vh / ch));
    }

    const observer = new ResizeObserver(update);
    observer.observe(viewport);
    observer.observe(content);
    update();
    return () => observer.disconnect();
  }, [watchKey]);

  const shellW = natural.w > 0 ? natural.w * scale : undefined;
  const shellH = natural.h > 0 ? natural.h * scale : undefined;

  return (
    <div ref={viewportRef} className="flex min-h-0 flex-1 items-center justify-center overflow-auto px-6 py-6">
      <div className="relative shrink-0" style={{ width: shellW, height: shellH }}>
        <div
          ref={contentRef}
          className="w-max origin-top-left"
          style={{ transform: `scale(${scale})` }}
        >
          {children}
        </div>
      </div>
    </div>
  );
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
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [lastSavedSig, setLastSavedSig] = useState<string | null>(null);
  const toolbarOutline = 'border-0 shadow-none';
  const serverCard = source.data;
  const serverKey = serverCard
    ? `${serverCard.uid}:${serverCard.updatedAt}:${serverCard.assets.profile ?? ''}:${serverCard.assets.companyLogo ?? ''}:${serverCard.assets.background ?? ''}`
    : null;
  const draftRef = useRef(draft);
  const lastSavedSigRef = useRef(lastSavedSig);
  const savingRef = useRef(false);
  draftRef.current = draft;
  lastSavedSigRef.current = lastSavedSig;

  // Replace the working copy when the server card changes (load, save, upload).
  if (serverCard && serverKey !== syncedKey) {
    setSyncedKey(serverKey);
    setDraft(cloneCard(serverCard));
    setLastSavedSig(cardSaveSignature(serverCard));
    setHistory([]);
    setFuture([]);
  }

  useEffect(() => {
    const cardUid = draft?.uid;
    if (cardUid == null) return;

    const timer = window.setInterval(() => {
      const current = draftRef.current;
      if (!current || savingRef.current) return;
      const sig = cardSaveSignature(current);
      if (sig === lastSavedSigRef.current) return;

      savingRef.current = true;
      void mutations.save
        .mutateAsync({ uid: current.uid, body: cardSaveBody(current) })
        .then((saved) => {
          const next = cloneCard(saved);
          const nextSig = cardSaveSignature(next);
          setDraft(next);
          setLastSavedSig(nextSig);
          lastSavedSigRef.current = nextSig;
          toast.success('Card auto-saved');
        })
        .catch(() => {
          toast.error('Auto-save failed');
        })
        .finally(() => {
          savingRef.current = false;
        });
    }, 30_000);

    return () => window.clearInterval(timer);
  }, [draft?.uid, mutations.save]);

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

  const isDirty = lastSavedSig != null && cardSaveSignature(draft) !== lastSavedSig;
  const isBusy = mutations.save.isPending || mutations.resetStyle.isPending || savingRef.current;

  const persist = async (quiet = false) => {
    if (!isDirty && quiet) return draft;
    savingRef.current = true;
    try {
      const saved = await mutations.save.mutateAsync({
        uid: draft.uid,
        body: cardSaveBody(draft),
      });
      const next = cloneCard(saved);
      const nextSig = cardSaveSignature(next);
      setDraft(next);
      setLastSavedSig(nextSig);
      lastSavedSigRef.current = nextSig;
      if (!quiet) toast.success('Card saved');
      return saved;
    } finally {
      savingRef.current = false;
    }
  };

  const togglePublish = async () => {
    const nextPublished = !draft.isPublished;
    if (isDirty) await persist(true);
    const saved = await mutations.publish.mutateAsync({ uid: draft.uid, isPublished: nextPublished });
    setDraft(cloneCard(saved));
    setLastSavedSig(cardSaveSignature(saved));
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
      setLastSavedSig(cardSaveSignature(saved));
      toast.success('Image saved');
    });
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border px-3 py-2">
        <Button type="button" variant="outline" size="icon-sm" className={toolbarOutline} aria-label="Undo" onClick={undo} disabled={history.length === 0}>
          <Undo2 size={16} />
        </Button>
        <Button type="button" variant="outline" size="icon-sm" className={toolbarOutline} aria-label="Redo" onClick={redo} disabled={future.length === 0}>
          <Redo2 size={16} />
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={() => void persist()}
          disabled={!isDirty || isBusy}
        >
          {mutations.save.isPending ? 'Saving…' : 'Save'}
        </Button>
        <Button
          type="button"
          size="sm"
          variant={draft.isPublished ? 'cancel' : 'success'}
          className="border-0 text-white"
          disabled={mutations.save.isPending || mutations.publish.isPending}
          onClick={() => void togglePublish()}
        >
          {draft.isPublished ? 'Unpublish' : 'Publish'}
        </Button>
        <Button type="button" size="sm" variant="outline" className={toolbarOutline} onClick={() => void share()}>
          <Share2 size={15} /> Share
        </Button>
        <Button type="button" size="sm" variant="outline" className={toolbarOutline} asChild>
          <Link href="/card-builder/cards">All</Link>
        </Button>
        <Button
          type="button"
          size="sm"
          variant="cancel"
          className="border-0"
          disabled={!isDirty || isBusy}
          onClick={() =>
            void mutations.resetStyle.mutateAsync(draft.uid).then((saved) => {
              const next = cloneCard(saved);
              setDraft(next);
              setLastSavedSig(cardSaveSignature(next));
              toast.success('Organisation style applied');
            })
          }
        >
          Reset
        </Button>
        <Button
          type="button"
          size="sm"
          className="border-0 bg-amber-500 text-white hover:bg-amber-600 hover:text-white"
          disabled={!isDirty || isBusy}
          asChild={isDirty && !isBusy}
        >
          {isDirty && !isBusy ? (
            <Link href="/card-builder/style">Default</Link>
          ) : (
            'Default'
          )}
        </Button>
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
        {leftOpen ? (
          <div className={cn('relative min-h-0 min-w-0', mode === 'edit' ? 'flex flex-1' : 'hidden', 'lg:flex lg:flex-none')}>
            <EditorPanel card={draft} section={section} setSection={setSection} update={update} onUpload={upload} />
            <button
              type="button"
              className="absolute top-1/2 right-0 z-10 hidden size-6 -translate-y-1/2 translate-x-1/2 items-center justify-center rounded-full bg-background text-muted-foreground shadow-sm hover:text-foreground lg:inline-flex"
              aria-label="Collapse editor panel"
              onClick={() => setLeftOpen(false)}
            >
              <ChevronLeft size={14} />
            </button>
          </div>
        ) : (
          <div className="hidden w-7 shrink-0 flex-col items-center border-r border-border bg-background pt-4 lg:flex">
            <button
              type="button"
              className="inline-flex size-6 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="Expand editor panel"
              onClick={() => setLeftOpen(true)}
            >
              <ChevronRight size={14} />
            </button>
          </div>
        )}

        <section
          className={cn(
            'relative min-h-0 min-w-0 flex-1 flex-col bg-muted',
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
          <PreviewFit
            watchKey={`${draft.uid}:${device}:${draft.design.fontSize}:${draft.design.layout}:${draft.design.radius}:${draft.design.fontFamily}:${draft.fields.length}:${draft.links.length}:${draft.design.actions.map((a) => `${a.id}:${a.enabled}`).join(',')}:${draft.extras.hours}:${draft.extras.services}`}
          >
            <CardPreview card={draft} device={device} shareUrl={draft.publicUrl} />
          </PreviewFit>
          <div className="flex h-12 shrink-0 items-center justify-between border-t border-border px-6 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-primary" /> Changes appear in real time
            </span>
          </div>
        </section>

        {rightOpen ? (
          <div className={cn('relative min-h-0 min-w-0', mode === 'templates' ? 'flex flex-1' : 'hidden', 'lg:flex lg:flex-none')}>
            <button
              type="button"
              className="absolute top-1/2 left-0 z-10 hidden size-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-background text-muted-foreground shadow-sm hover:text-foreground lg:inline-flex"
              aria-label="Collapse templates panel"
              onClick={() => setRightOpen(false)}
            >
              <ChevronRight size={14} />
            </button>
            <TemplatePanel
              selected={draft.design.layout}
              onSelect={(layout) => {
                update((card) => { card.design = designForTemplate(layout, card.design); });
                if (window.innerWidth < 1024) setMode('preview');
              }}
            />
          </div>
        ) : (
          <div className="hidden w-7 shrink-0 flex-col items-center border-l border-border bg-background pt-4 lg:flex">
            <button
              type="button"
              className="inline-flex size-6 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="Expand templates panel"
              onClick={() => setRightOpen(true)}
            >
              <ChevronLeft size={14} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
