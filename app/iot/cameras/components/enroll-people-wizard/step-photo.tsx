'use client';

import * as React from 'react';
import type { Control, UseFormSetValue } from 'react-hook-form';
import { Camera, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  formatImageSizeLabel,
  isAllowedEnrollmentImage,
  type EnrollPeopleWizardValues,
} from '@/lib/view-enrollment/schemas';
import toast from 'react-hot-toast';

export function StepPhoto({
  control,
  setValue,
  imageBase64,
  imageFileName,
  imageSizeLabel,
}: {
  control: Control<EnrollPeopleWizardValues>;
  setValue: UseFormSetValue<EnrollPeopleWizardValues>;
  imageBase64: string;
  imageFileName: string | null | undefined;
  imageSizeLabel: string | null | undefined;
}) {
  const { t } = useTranslation('screens');
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = React.useState(false);

  function clearPhoto() {
    setValue('imageBase64', '', { shouldValidate: true });
    setValue('imageFileName', null);
    setValue('imageSizeLabel', null);
    if (inputRef.current) inputRef.current.value = '';
  }

  function readFile(file: File) {
    const error = isAllowedEnrollmentImage(file);
    if (error) {
      toast.error(
        error === 'type'
          ? t('pages.cameras.enroll.errors.imageType')
          : t('pages.cameras.enroll.errors.imageSize')
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const b64 = result.includes(',') ? result.split(',')[1] : result;
      if (!b64) {
        toast.error(t('pages.cameras.enroll.errors.imageRead'));
        return;
      }
      setValue('imageBase64', b64, { shouldValidate: true });
      setValue('imageFileName', file.name);
      setValue('imageSizeLabel', formatImageSizeLabel(file.size));
    };
    reader.readAsDataURL(file);
  }

  function onFiles(files: FileList | null) {
    const file = files?.[0];
    if (file) readFile(file);
  }

  const previewSrc = imageBase64
    ? `data:image/jpeg;base64,${imageBase64}`
    : null;

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {t('pages.cameras.enroll.photo.intro')}
      </p>
      <FormField
        control={control}
        name="imageBase64"
        render={() => (
          <FormItem>
            <FormLabel>{t('pages.cameras.enroll.photo.label')}</FormLabel>
            <FormControl>
              <div
                role="button"
                tabIndex={0}
                className={cn(
                  'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/20 px-4 py-10 text-center transition-colors',
                  dragging && 'border-violet-500 bg-violet-50/50 dark:bg-violet-950/20'
                )}
                onClick={() => inputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    inputRef.current?.click();
                  }
                }}
                onDragEnter={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  onFiles(e.dataTransfer.files);
                }}
              >
                <Camera className="size-8 text-muted-foreground" aria-hidden />
                <p className="text-sm text-muted-foreground">
                  {t('pages.cameras.enroll.photo.drop')}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t('pages.cameras.enroll.photo.hint')}
                </p>
                <input
                  ref={inputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/jpg"
                  className="sr-only"
                  onChange={(e) => onFiles(e.target.files)}
                />
              </div>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {previewSrc && imageFileName ? (
        <div className="flex items-center gap-3 rounded-md border border-border bg-background p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewSrc}
            alt=""
            className="size-12 rounded object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{imageFileName}</p>
            {imageSizeLabel ? (
              <p className="text-xs text-muted-foreground">{imageSizeLabel}</p>
            ) : null}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0"
            onClick={clearPhoto}
            aria-label={t('pages.cameras.enroll.photo.remove')}
          >
            <X className="size-4" />
          </Button>
        </div>
      ) : null}
    </div>
  );
}
