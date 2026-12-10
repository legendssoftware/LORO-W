'use client';

import type { Dispatch, SetStateAction } from 'react';
import type { AxiosInstance } from 'axios';
import { Eye, ImageIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import type { CreateOrganisationBannerBody } from '@/api/types/organisation-banner';
import { LogoField } from '@/components/settings/logo-field';
import { StepFormDialog, useStepNavigation, type StepDefinition } from '@/components/step-form';
import { Button } from '@/components/ui/button';
import { DateTimePickerField } from '@/components/ui/date-time-picker-field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  defaultEndsAtIso,
  fromDateTimeLocalValue,
  toDateTimeLocalValue,
} from '@/lib/banner-schedule';

export const BANNER_CATEGORIES = [
  { value: 'news', label: 'News' },
  { value: 'promotions', label: 'Promotions' },
  { value: 'events', label: 'Events' },
  { value: 'blog', label: 'Blog' },
  { value: 'other', label: 'Other' },
] as const;

type BannerStepId = 'content' | 'schedule' | 'image';

const BANNER_STEPS: readonly (StepDefinition & { id: BannerStepId })[] = [
  { id: 'content', label: 'Content' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'image', label: 'Image' },
];

function validateBannerStep(
  form: CreateOrganisationBannerBody,
  step: BannerStepId
): string | null {
  switch (step) {
    case 'content':
      if (!form.title.trim()) return 'Title is required';
      if (!form.subtitle.trim()) return 'Subtitle is required';
      if (!form.description.trim()) return 'Description is required';
      if (!form.category.trim()) return 'Category is required';
      return null;
    case 'schedule': {
      if (!form.startsAt) return 'Start time is required';
      const start = new Date(form.startsAt);
      if (Number.isNaN(start.getTime())) return 'Start time is invalid';
      if (form.endsAt) {
        const end = new Date(form.endsAt);
        if (Number.isNaN(end.getTime())) return 'End time is invalid';
        if (end <= start) return 'End time must be after start time';
      }
      return null;
    }
    case 'image':
      return form.image.trim() ? null : 'Image URL or upload is required';
    default: {
      const _exhaustive: never = step;
      return _exhaustive;
    }
  }
}

/** First validation message across all banner steps, or null when the form is complete. */
export function validateBannerForm(form: CreateOrganisationBannerBody): string | null {
  for (const step of BANNER_STEPS) {
    const error = validateBannerStep(form, step.id);
    if (error) return error;
  }
  return null;
}

function firstInvalidStep(form: CreateOrganisationBannerBody): number {
  return BANNER_STEPS.findIndex((step) => validateBannerStep(form, step.id) != null);
}

/** Create or edit an organisation banner in three steps: content, schedule, image. */
export function BannerFormDialog({
  open,
  onOpenChange,
  isNew,
  form,
  setForm,
  client,
  isPending,
  onSave,
  onPreview,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isNew: boolean;
  form: CreateOrganisationBannerBody;
  setForm: Dispatch<SetStateAction<CreateOrganisationBannerBody>>;
  client: AxiosInstance;
  isPending: boolean;
  onSave: () => void;
  onPreview: () => void;
}) {
  const nav = useStepNavigation({
    steps: BANNER_STEPS,
    mode: isNew ? 'create' : 'edit',
    validateStep: (index) => {
      const step = BANNER_STEPS[index];
      if (!step) return true;
      const error = validateBannerStep(form, step.id);
      if (error) toast.error(error);
      return error == null;
    },
  });
  const stepId = nav.steps[nav.step]?.id;
  const formError = validateBannerForm(form);

  return (
    <StepFormDialog
      open={open}
      onOpenChange={onOpenChange}
      icon={ImageIcon}
      title={isNew ? 'Create banner' : 'Edit banner'}
      description={
        isNew
          ? 'Published banners in their play window are added at position 1 when saved. Schedule a future start to plan ahead.'
          : undefined
      }
      nav={nav}
      onSubmit={(event) => {
        event.preventDefault();
        const invalid = firstInvalidStep(form);
        if (invalid >= 0) {
          toast.error(formError ?? 'Banner is incomplete');
          nav.jumpTo(invalid);
          return;
        }
        onSave();
      }}
      isPending={isPending}
      submitLabel="Save banner"
      contentClassName="sm:max-w-2xl"
      footerExtra={
        <Button
          type="button"
          variant="outline"
          onClick={onPreview}
          disabled={Boolean(formError)}
        >
          <Eye className="mr-2 size-4" />
          Preview
        </Button>
      }
    >
      {stepId === 'content' && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="banner-title">Title</Label>
            <Input
              id="banner-title"
              value={form.title}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="e.g. Summer Sale"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="banner-subtitle">Subtitle</Label>
            <Input
              id="banner-subtitle"
              value={form.subtitle}
              onChange={(e) => setForm((prev) => ({ ...prev, subtitle: e.target.value }))}
              placeholder="e.g. Up to 30% off"
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="banner-description">Description</Label>
            <Textarea
              id="banner-description"
              rows={4}
              value={form.description}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Short banner copy for the app carousel"
            />
          </div>
          <div className="space-y-2">
            <Label>Category</Label>
            <Select
              value={form.category}
              onValueChange={(value) => setForm((prev) => ({ ...prev, category: value }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {BANNER_CATEGORIES.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      {stepId === 'schedule' && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex items-center gap-3 md:col-span-2">
            <Switch
              id="banner-published"
              checked={form.isPublished ?? true}
              onCheckedChange={(checked) => setForm((prev) => ({ ...prev, isPublished: checked }))}
            />
            <Label htmlFor="banner-published">Published in mobile app</Label>
          </div>
          <div className="space-y-2">
            <Label htmlFor="banner-starts-at">Start time</Label>
            <DateTimePickerField
              id="banner-starts-at"
              value={toDateTimeLocalValue(form.startsAt)}
              onChange={(next) => {
                if (!next) return;
                setForm((prev) => ({ ...prev, startsAt: fromDateTimeLocalValue(next) }));
              }}
            />
          </div>
          <div className="flex items-center gap-3">
            <Switch
              id="banner-no-end"
              checked={!form.endsAt}
              onCheckedChange={(checked) =>
                setForm((prev) => ({
                  ...prev,
                  endsAt: checked ? null : prev.endsAt ?? defaultEndsAtIso(),
                }))
              }
            />
            <Label htmlFor="banner-no-end">No end date</Label>
          </div>
          {form.endsAt ? (
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="banner-ends-at">End time</Label>
              <DateTimePickerField
                id="banner-ends-at"
                value={toDateTimeLocalValue(form.endsAt)}
                onChange={(next) =>
                  setForm((prev) => ({
                    ...prev,
                    endsAt: next ? fromDateTimeLocalValue(next) : null,
                  }))
                }
              />
            </div>
          ) : null}
          <p className="text-xs text-muted-foreground md:col-span-2">
            Published banners play only inside this window. Add scheduled banners to a carousel slot
            so they go live automatically at start time.
          </p>
        </div>
      )}

      {stepId === 'image' && (
        <LogoField
          client={client}
          value={form.image}
          onChange={(url) => setForm((prev) => ({ ...prev, image: url }))}
          urlInputId="banner-image"
        />
      )}
    </StepFormDialog>
  );
}
