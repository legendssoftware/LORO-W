'use client';

import { useCallback, useMemo, useState } from 'react';
import type { FieldErrors, FieldValues, Path, UseFormReturn } from 'react-hook-form';
import {
  canJumpToStep,
  clampStep,
  collectErrorPaths,
  findFirstErrorStep,
  getErrorSteps,
  type StepDefinition,
  type StepFormMode,
} from './step-form-logic';

export interface StepNavigation {
  step: number;
  total: number;
  steps: readonly StepDefinition[];
  mode: StepFormMode;
  isFirst: boolean;
  isLast: boolean;
  errorSteps: number[];
  next: () => Promise<boolean>;
  back: () => void;
  goTo: (target: number) => void;
  canJump: (target: number) => boolean;
  /** Programmatic jump that bypasses the create-mode visit rule (e.g. after a server error). */
  jumpTo: (target: number) => void;
  reset: () => void;
}

const NO_ERROR_STEPS: number[] = [];

/**
 * Step state for forms without react-hook-form (controlled state).
 * @param validateStep optional per-step gate run before Next.
 */
export function useStepNavigation({
  steps,
  mode = 'create',
  validateStep,
  errorSteps = NO_ERROR_STEPS,
}: {
  steps: readonly StepDefinition[];
  mode?: StepFormMode;
  validateStep?: (step: number) => boolean | Promise<boolean>;
  errorSteps?: number[];
}): StepNavigation {
  const total = steps.length;
  const [step, setStep] = useState(0);
  const [maxVisited, setMaxVisited] = useState(0);

  const next = useCallback(async () => {
    const valid = validateStep ? await validateStep(step) : true;
    if (!valid) return false;
    const target = clampStep(step + 1, total);
    setStep(target);
    setMaxVisited((v) => Math.max(v, target));
    return true;
  }, [step, total, validateStep]);

  const back = useCallback(() => setStep((s) => clampStep(s - 1, total)), [total]);

  const canJump = useCallback(
    (target: number) => canJumpToStep({ mode, target, maxVisited, total }),
    [mode, maxVisited, total]
  );

  const goTo = useCallback(
    (target: number) => {
      if (!canJumpToStep({ mode, target, maxVisited, total })) return;
      setStep(target);
    },
    [mode, maxVisited, total]
  );

  const reset = useCallback(() => {
    setStep(0);
    setMaxVisited(0);
  }, []);

  const jumpTo = useCallback(
    (target: number) => {
      const clamped = clampStep(target, total);
      setStep(clamped);
      setMaxVisited((v) => Math.max(v, clamped));
    },
    [total]
  );

  return useMemo(
    () => ({
      step: clampStep(step, total),
      total,
      steps,
      mode,
      isFirst: step === 0,
      isLast: step >= total - 1,
      errorSteps,
      next,
      back,
      goTo,
      canJump,
      reset,
      jumpTo,
    }),
    [step, total, steps, mode, errorSteps, next, back, goTo, canJump, reset, jumpTo]
  );
}

/**
 * Step state bound to a react-hook-form instance: Next validates the current step's
 * fields, steps with errors are flagged, and a failed submit jumps to the first errored step.
 */
export function useStepForm<TValues extends FieldValues>({
  form,
  steps,
  mode = 'create',
}: {
  form: UseFormReturn<TValues>;
  steps: readonly StepDefinition[];
  mode?: StepFormMode;
}) {
  const errors = form.formState.errors;
  const errorPaths = collectErrorPaths(errors);
  const errorKey = errorPaths.join('|');
  const errorSteps = useMemo(
    () => getErrorSteps(steps, errorKey ? errorKey.split('|') : []),
    [steps, errorKey]
  );

  const validateStep = useCallback(
    async (index: number) => {
      const fields = steps[index]?.fields;
      if (!fields?.length) return true;
      return form.trigger(fields as unknown as Path<TValues>[]);
    },
    [form, steps]
  );

  const nav = useStepNavigation({ steps, mode, validateStep, errorSteps });
  const { jumpTo } = nav;

  const handleInvalid = useCallback(
    (invalid: FieldErrors<TValues>) => {
      const target = findFirstErrorStep(steps, collectErrorPaths(invalid));
      if (target >= 0) jumpTo(target);
    },
    [steps, jumpTo]
  );

  return { ...nav, handleInvalid };
}
