'use client';

import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Loader2Icon } from '@/lib/icons';
import { cn } from '@/lib/utils';
import type { StepFormMode } from './step-form-logic';

/** Same violet primary action as Add user on the staff page. */
const PRIMARY_ACTION_CLASS =
  'h-9 flex-1 border-0 bg-violet-600 px-4 text-white hover:bg-violet-700 sm:min-w-[100px] sm:flex-none dark:bg-violet-600 dark:text-white dark:hover:bg-violet-500 [&_svg]:text-white focus-visible:ring-violet-500/40';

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
  return (
    <div
      className={cn(
        'flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between',
        className
      )}
    >
      <div className="flex w-full flex-wrap gap-3 sm:w-auto">
        {!isFirst && (
          <Button
            type="button"
            variant="outline"
            className="h-9 flex-1 sm:flex-none"
            onClick={onBack}
            disabled={isPending}
          >
            {t('actions.back')}
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          className="h-9 flex-1 sm:flex-none"
          onClick={onCancel}
          disabled={isPending}
        >
          {t('actions.cancel')}
        </Button>
        {extra}
      </div>
      <div className="flex w-full gap-3 sm:ml-auto sm:w-auto">
        {!isLast && (
          <Button
            type="button"
            className={PRIMARY_ACTION_CLASS}
            onClick={onNext}
            disabled={isPending}
          >
            {t('actions.next')}
          </Button>
        )}
        {showSave && (
          <Button
            type={onSubmit ? 'button' : 'submit'}
            onClick={onSubmit}
            className={PRIMARY_ACTION_CLASS}
            disabled={isPending || submitDisabled}
          >
            {isPending ? (
              <>
                <Loader2Icon className="size-4 animate-spin" />
                {t('actions.saving')}
              </>
            ) : (
              submitLabel ?? t('actions.save')
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
