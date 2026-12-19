'use client';

import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight, Save, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Loader2Icon } from '@/lib/icons';
import { cn } from '@/lib/utils';
import type { StepFormMode } from './step-form-logic';

/** Same violet primary action as Add user on the staff page. */
const PRIMARY_ACTION_CLASS =
  'h-9 shrink-0 border-0 bg-violet-600 px-2 text-white hover:bg-violet-700 sm:min-w-[100px] sm:px-4 dark:bg-violet-600 dark:text-white dark:hover:bg-violet-500 [&_svg]:text-white focus-visible:ring-violet-500/40';

const SECONDARY_ACTION_CLASS = 'h-9 shrink-0 px-2 sm:px-4';

export interface StepFooterProps {
  isFirst: boolean;
  isLast: boolean;
  isPending?: boolean;
  mode?: StepFormMode;
  onBack: () => void;
  onNext: () => void;
  onCancel: () => void;
  /** When set the save button is `type="button"` and calls this instead of submitting the form. */
  onSubmit?: () => void;
  submitLabel?: string;
  submitDisabled?: boolean;
  /** Extra controls on the left (e.g. a delete button). */
  extra?: ReactNode;
  className?: string;
}

/** Back / Cancel on the left; Next or Save on the right. Edit mode shows Save on every step. */
export function StepFooter({
  isFirst,
  isLast,
  isPending = false,
  mode = 'create',
  onBack,
  onNext,
  onCancel,
  onSubmit,
  submitLabel,
  submitDisabled = false,
  extra,
  className,
}: StepFooterProps) {
  const { t } = useTranslation('screens');
  const showSave = isLast || mode === 'edit';
  const saveLabel = submitLabel ?? t('actions.save');
  return (
    <div
      className={cn(
        'flex flex-row flex-wrap items-center justify-between gap-2 pt-2 sm:gap-3',
        className
      )}
    >
      <div className="flex min-w-0 flex-nowrap items-center gap-2 sm:gap-3">
        {!isFirst && (
          <Button
            type="button"
            variant="outline"
            className={SECONDARY_ACTION_CLASS}
            onClick={onBack}
            disabled={isPending}
            aria-label={t('actions.back')}
          >
            <ChevronLeft className="size-4 shrink-0" aria-hidden />
            <span className="hidden sm:inline">{t('actions.back')}</span>
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          className={SECONDARY_ACTION_CLASS}
          onClick={onCancel}
          disabled={isPending}
          aria-label={t('actions.cancel')}
        >
          <X className="size-4 shrink-0" aria-hidden />
          <span className="hidden sm:inline">{t('actions.cancel')}</span>
        </Button>
        {extra}
      </div>
      <div className="ml-auto flex min-w-0 flex-nowrap items-center gap-2 sm:gap-3">
        {!isLast && (
          <Button
            type="button"
            className={PRIMARY_ACTION_CLASS}
            onClick={onNext}
            disabled={isPending}
            aria-label={t('actions.next')}
          >
            <span className="hidden sm:inline">{t('actions.next')}</span>
            <ChevronRight className="size-4 shrink-0" aria-hidden />
          </Button>
        )}
        {showSave && (
          <Button
            type={onSubmit ? 'button' : 'submit'}
            onClick={onSubmit}
            className={PRIMARY_ACTION_CLASS}
            disabled={isPending || submitDisabled}
            aria-label={isPending ? t('actions.saving') : saveLabel}
          >
            {isPending ? (
              <>
                <Loader2Icon className="size-4 animate-spin" />
                <span className="hidden sm:inline">{t('actions.saving')}</span>
              </>
            ) : (
              <>
                <Save className="size-4 shrink-0" aria-hidden />
                <span className="hidden sm:inline">{saveLabel}</span>
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
