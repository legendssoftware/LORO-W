'use client';

import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

export interface StepIndicatorProps {
  steps: readonly { id: string; label: string }[];
  currentStep: number;
  onStepClick?: (index: number) => void;
  /** Disables individual circles when `onStepClick` is set (e.g. unvisited create steps). */
  isStepClickable?: (index: number) => boolean;
  errorSteps?: readonly number[];
  /** Show every step name, including when there are many steps. */
  showLabels?: boolean;
  className?: string;
}

/** Numbered step circles (violet active, tinted complete, red ring for steps with errors). */
export function StepIndicator({
  steps,
  currentStep,
  onStepClick,
  isStepClickable,
  errorSteps = [],
  showLabels = false,
  className,
}: StepIndicatorProps) {
  const { t } = useTranslation('screens');
  return (
    <nav
      aria-label={t('stepForm.stepNav')}
      className={cn('-mx-1 overflow-x-auto px-1 pb-2', className)}
    >
      <ol className="mx-auto flex w-max min-w-full items-start justify-center gap-2">
        {steps.map((step, index) => {
          const isActive = index === currentStep;
          const isComplete = index < currentStep;
          const hasError = errorSteps.includes(index);
          const clickable = onStepClick != null && (isStepClickable?.(index) ?? true);
          const circle = (
            <span
              className={cn(
                'flex size-8 items-center justify-center rounded-full text-xs font-medium transition-colors',
                isActive && 'bg-violet-600 text-white',
                isComplete && !isActive && 'bg-violet-600/20 text-violet-700 dark:text-violet-300',
                !isActive && !isComplete && 'bg-muted text-muted-foreground',
                hasError && 'ring-2 ring-red-500 ring-offset-1 ring-offset-background'
              )}
            >
              {index + 1}
            </span>
          );
          const label = (
            <span
              title={step.label}
              className={cn(
                'max-w-[7.5rem] truncate text-center text-xs',
                showLabels
                  ? 'block'
                  : steps.length > 5
                    ? 'hidden md:block'
                    : 'hidden sm:block',
                isActive ? 'text-foreground font-medium' : 'text-muted-foreground',
                hasError && 'text-red-600 dark:text-red-400'
              )}
            >
              {step.label}
            </span>
          );
          return (
            <li key={step.id} className="flex items-start gap-2">
              {clickable ? (
                <button
                  type="button"
                  onClick={() => onStepClick(index)}
                  aria-current={isActive ? 'step' : undefined}
                  aria-label={hasError ? `${step.label} (${t('stepForm.hasErrors')})` : step.label}
                  className="flex flex-col items-center gap-1 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                >
                  {circle}
                  {label}
                </button>
              ) : (
                <div
                  aria-current={isActive ? 'step' : undefined}
                  aria-label={step.label}
                  className={cn(
                    'flex flex-col items-center gap-1',
                    onStepClick != null && 'cursor-not-allowed opacity-70'
                  )}
                >
                  {circle}
                  {label}
                </div>
              )}
              {index < steps.length - 1 && (
                <span
                  aria-hidden
                  className={cn(
                    'mt-4 hidden h-px w-6 sm:block',
                    index < currentStep ? 'bg-violet-600/40' : 'bg-border'
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
