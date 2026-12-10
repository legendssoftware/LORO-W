'use client';

import { useEffect, type FormEvent, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DetailDialogCloseButton,
  DETAIL_DIALOG_CONTENT_CLASS,
} from '@/components/detail-dialog/detail-dialog-primitives';
import { cn } from '@/lib/utils';
import { StepFooter } from './step-footer';
import { StepIndicator } from './step-indicator';
import type { StepNavigation } from './use-step-form';

export interface StepFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  icon?: LucideIcon;
  description?: ReactNode;
  nav: StepNavigation;
  /** Form submit handler, typically `form.handleSubmit(onValid, nav.handleInvalid)`. */
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  isPending?: boolean;
  submitLabel?: string;
  submitDisabled?: boolean;
  footerExtra?: ReactNode;
  contentClassName?: string;
  bodyClassName?: string;
  /** Rendered above the step indicator (e.g. a status banner). */
  header?: ReactNode;
  children: ReactNode;
}

/**
 * Dialog shell for multi-step create/edit forms: title, "Step X of N" description,
 * clickable indicator, a fixed-height body for the active step, and Back/Next/Save footer.
 * Wrap it in `<Form {...form}>` when the steps use react-hook-form fields.
 */
export function StepFormDialog({
  open,
  onOpenChange,
  title,
  icon: Icon,
  description,
  nav,
  onSubmit,
  isPending = false,
  submitLabel,
  submitDisabled,
  footerExtra,
  contentClassName,
  bodyClassName,
  header,
  children,
}: StepFormDialogProps) {
  const { t } = useTranslation('screens');
  const { reset } = nav;

  useEffect(() => {
    if (!open) reset();
  }, [open, reset]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // Enter in a single-input step submits implicitly; advance instead of saving early.
    if (!nav.isLast && nav.mode === 'create') {
      event.preventDefault();
      void nav.next();
      return;
    }
    onSubmit(event);
  }

  const current = nav.steps[nav.step];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className={cn(DETAIL_DIALOG_CONTENT_CLASS, contentClassName)}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute top-4 right-4 z-10">
          <DetailDialogCloseButton />
        </div>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {Icon ? <Icon className="size-5" aria-hidden /> : null}
            {title}
          </DialogTitle>
          <DialogDescription>
            {t('stepForm.stepOf', {
              current: nav.step + 1,
              total: nav.total,
              label: current?.label ?? '',
            })}
            {description ? <> {description}</> : null}
          </DialogDescription>
        </DialogHeader>

        {header}

        {nav.total > 1 && (
          <StepIndicator
            steps={nav.steps}
            currentStep={nav.step}
            onStepClick={nav.goTo}
            isStepClickable={nav.canJump}
            errorSteps={nav.errorSteps}
          />
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div
            className={cn(
              'min-h-[240px] max-h-[min(52vh,520px)] overflow-y-auto pr-1',
              bodyClassName
            )}
          >
            {children}
          </div>
          <StepFooter
            isFirst={nav.isFirst}
            isLast={nav.isLast}
            isPending={isPending}
            mode={nav.mode}
            onBack={nav.back}
            onNext={() => void nav.next()}
            onCancel={() => onOpenChange(false)}
            submitLabel={submitLabel}
            submitDisabled={submitDisabled}
            extra={footerExtra}
          />
        </form>
      </DialogContent>
    </Dialog>
  );
}
