'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchPublicCard, publicVcardUrl, submitPublicLead } from '@/api/endpoints/card-builder';
import { CardPreview } from '@/components/card-builder/card-preview';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export function PublicCardPage({ slug }: { slug: string }) {
  const card = useQuery({
    queryKey: ['public-card', slug],
    queryFn: () => fetchPublicCard(slug),
    retry: false,
  });
  const [exchangeOpen, setExchangeOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    jobTitle: '',
    note: '',
    website: '',
  });

  if (card.isLoading) return <p className="p-8 text-center text-sm text-muted-foreground">Loading card…</p>;
  if (card.isError) {
    const missing = card.error instanceof Error && card.error.message === 'missing';
    return (
      <p className="p-8 text-center text-sm">
        {missing ? 'This card is not published.' : 'Could not load this card.'}
      </p>
    );
  }
  if (!card.data) return null;

  const saveEnabled = card.data.design.actions.some((action) => action.id === 'save' && action.enabled);

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-8">
      <div className="flex gap-2">
        {saveEnabled ? (
          <Button type="button" className="min-h-11 flex-1" asChild>
            <a href={publicVcardUrl(slug)}>Save Contact</a>
          </Button>
        ) : null}
        <Button type="button" className="min-h-11 flex-1" onClick={() => setExchangeOpen(true)}>
          Exchange Details
        </Button>
      </div>
      <CardPreview card={card.data} shareUrl={typeof window === 'undefined' ? card.data.publicUrl : window.location.href} />
      <Dialog open={exchangeOpen} onOpenChange={setExchangeOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Share my details</DialogTitle>
          </DialogHeader>
          {sent ? (
            <p className="text-sm">Thanks. Your details were sent.</p>
          ) : (
            <form
              className="space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                setError('');
                if (!form.name.trim() || (!form.email.trim() && !form.phone.trim())) {
                  setError('Enter your name and an email or phone number.');
                  return;
                }
                void submitPublicLead(slug, form)
                  .then(() => setSent(true))
                  .catch((submitError: unknown) => {
                    setError(submitError instanceof Error ? submitError.message : 'Could not send your details.');
                  });
              }}
            >
              <div className="hidden" aria-hidden="true">
                <Label htmlFor="website">Website</Label>
                <Input
                  id="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.website}
                  onChange={(event) => setForm({ ...form, website: event.target.value })}
                />
              </div>
              <Label htmlFor="visitor-name">Name</Label>
              <Input id="visitor-name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
              <Label htmlFor="visitor-email">Email</Label>
              <Input id="visitor-email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
              <Label htmlFor="visitor-phone">Phone</Label>
              <Input id="visitor-phone" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
              <Label htmlFor="visitor-company">Company</Label>
              <Input id="visitor-company" value={form.company} onChange={(event) => setForm({ ...form, company: event.target.value })} />
              <Label htmlFor="visitor-title">Job title</Label>
              <Input id="visitor-title" value={form.jobTitle} onChange={(event) => setForm({ ...form, jobTitle: event.target.value })} />
              <Label htmlFor="visitor-note">Note</Label>
              <Textarea id="visitor-note" value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} />
              {error ? <p className="text-sm text-destructive">{error}</p> : null}
              <Button type="submit" className="min-h-11 w-full">
                Share my details
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}
