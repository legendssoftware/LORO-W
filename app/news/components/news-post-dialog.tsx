'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Calendar, ImageIcon, Newspaper, Type } from 'lucide-react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { useApiClient, useSessionSync } from '@/api/hooks';
import { deleteNews, saveNews, type NewsItem } from '@/api/endpoints/news';
import { IconField, IconInput, IconTextarea } from '@/components/icon-field';
import { FormOptionPicker, StepFormDialog, useStepNavigation, type StepDefinition } from '@/components/step-form';
import { Button } from '@/components/ui/button';
import { DateTimePickerField } from '@/components/ui/date-time-picker-field';
import { getQueryErrorMessage } from '@/lib/api/query-error';
import { filterGlyphClass } from '@/lib/filter-glyphs';
import { cn } from '@/lib/utils';

export const NEWS_CATEGORIES = [
  { value: 'news', labelKey: 'chrome.news.category.news', icon: Newspaper },
  { value: 'event', labelKey: 'chrome.news.category.event', icon: Calendar },
  { value: 'announcement', labelKey: 'chrome.news.category.announcement', icon: Type },
] as const;

const NEWS_STEPS: StepDefinition[] = [
  { id: 'content', label: 'Content' },
  { id: 'publishing', label: 'Publishing' },
];

function initialCategory(item: NewsItem | null): string {
  const value = item?.category;
  return value && NEWS_CATEGORIES.some((entry) => entry.value === value) ? value : 'news';
}

/**
 * Create or edit a news post in two steps: content, then publishing.
 * Remount with a new `key` per opened item so local state starts from that item.
 */
export function NewsPostDialog({
  item,
  onClose,
}: {
  item: NewsItem | null;
  onClose: () => void;
}) {
  const { t } = useTranslation('screens');
  const client = useApiClient();
  const queryClient = useQueryClient();
  const { backendUserData } = useSessionSync();
  const isEdit = Boolean(item?.ref);

  const [title, setTitle] = useState(item?.title ?? '');
  const [subtitle, setSubtitle] = useState(item?.subtitle ?? '');
  const [content, setContent] = useState(item?.content ?? '');
  const [category, setCategory] = useState(() => initialCategory(item));
  const [coverImage, setCoverImage] = useState(item?.coverImage ?? '');
  const [publishingDate, setPublishingDate] = useState(() =>
    item?.publishingDate
      ? item.publishingDate.slice(0, 16)
      : isEdit
        ? ''
        : new Date().toISOString().slice(0, 16)
  );

  const save = useMutation({
    mutationFn: (next: NewsItem) =>
      saveNews(client, {
        ...next,
        author: backendUserData?.uid ? { uid: backendUserData.uid } : undefined,
        branch: backendUserData?.branch?.uid ? { uid: backendUserData.branch.uid } : undefined,
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['news'] }),
  });

  const nav = useStepNavigation({
    steps: NEWS_STEPS,
    mode: isEdit ? 'edit' : 'create',
    validateStep: (index) => {
      if (index !== 0 || title.trim()) return true;
      toast.error(t('forms.news.title'));
      return false;
    },
  });
  const stepId = nav.steps[nav.step]?.id;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim()) {
      nav.jumpTo(0);
      return;
    }
    void save
      .mutateAsync({
        ...item,
        title,
        subtitle: subtitle || title,
        content,
        category,
        coverImage,
        thumbnail: coverImage,
        publishingDate: publishingDate
          ? new Date(publishingDate).toISOString()
          : new Date().toISOString(),
      })
      .then(
        () => {
          toast.success('Saved');
          onClose();
        },
        (error: unknown) => toast.error(getQueryErrorMessage(error, 'Could not save')),
      );
  }

  function remove() {
    const ref = item?.ref;
    if (!ref) return;
    void deleteNews(client, ref).then(() => {
      toast.success('Deleted');
      onClose();
      void queryClient.invalidateQueries({ queryKey: ['news'] });
    });
  }

  return (
    <StepFormDialog
      open={item != null}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
      icon={Newspaper}
      title={t('chrome.news.post')}
      nav={nav}
      onSubmit={submit}
      isPending={save.isPending}
      contentClassName="sm:max-w-lg"
      footerExtra={
        isEdit ? (
          <Button type="button" variant="destructive" onClick={remove}>
            {t('actions.delete')}
          </Button>
        ) : null
      }
    >
      {stepId === 'content' && (
        <div className="grid gap-3">
          <IconField icon={Type} label={t('forms.news.title')}>
            <IconInput
              icon={Type}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={t('forms.news.titlePlaceholder')}
            />
          </IconField>
          <IconField icon={Type} label={t('forms.news.subtitle')}>
            <IconInput
              icon={Type}
              value={subtitle}
              onChange={(event) => setSubtitle(event.target.value)}
              placeholder={t('forms.news.subtitlePlaceholder')}
            />
          </IconField>
          <IconField icon={Newspaper} label={t('forms.news.body')}>
            <IconTextarea
              icon={Newspaper}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder={t('forms.news.bodyPlaceholder')}
            />
          </IconField>
        </div>
      )}
      {stepId === 'publishing' && (
        <div className="grid gap-3">
          <IconField icon={Newspaper} label={t('forms.news.category')}>
            <FormOptionPicker
              value={category}
              onValueChange={setCategory}
              placeholder={t('forms.news.categoryPlaceholder')}
              options={NEWS_CATEGORIES.map((entry) => ({
                value: entry.value,
                label: t(entry.labelKey),
                icon: <entry.icon className={cn('size-4', filterGlyphClass(entry.value, 'news'))} aria-hidden />,
              }))}
            />
          </IconField>
          <IconField icon={ImageIcon} label={t('forms.news.coverImage')}>
            <IconInput
              icon={ImageIcon}
              value={coverImage}
              onChange={(event) => setCoverImage(event.target.value)}
              placeholder={t('forms.news.urlPlaceholder')}
            />
          </IconField>
          <IconField icon={Calendar} label={t('forms.news.publishingDate')}>
            <DateTimePickerField
              value={publishingDate}
              onChange={setPublishingDate}
              aria-label={t('forms.news.publishingDate')}
            />
          </IconField>
        </div>
      )}
    </StepFormDialog>
  );
}
