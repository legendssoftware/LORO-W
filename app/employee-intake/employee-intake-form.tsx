'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useForm, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  completeIntake,
  getIntakeByToken,
  uploadIntakeDocument,
  type EmployeeIntakeMetadata,
} from '@/api/endpoints/employee-intake';
import {
  buildCompleteIntakeBody,
  EMPLOYEE_INTAKE_STEP_FIELDS,
  EMPLOYEE_INTAKE_STEP_KEYS,
  employeeIntakeProfileUpdateSchema,
  employeeIntakeSchema,
  employeeIntakeStepForFieldPath,
  getDefaultEmployeeIntakeValues,
  INTAKE_MAX_FILE_BYTES,
  type EmployeeIntakeFormValues,
} from '@/lib/user-form/employee-intake-schema';
import {
  clearEmployeeIntakeDraft,
  readEmployeeIntakeDraft,
  writeEmployeeIntakeDraft,
} from '@/lib/user-form/employee-intake-draft';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { formPlaceholder } from '@/lib/form-placeholders';
import { EmployeeIntakeSteps } from './employee-intake-steps';
import { LoadingSpinner } from '@/components/loading-spinner';
import { LanguageSwitcher } from '@/components/language-switcher';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';

const TOTAL_STEPS = EMPLOYEE_INTAKE_STEP_KEYS.length;
const DRAFT_SAVE_DEBOUNCE_MS = 400;

function isPrefillFilled(value: unknown): boolean {
  if (value == null) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value === 'boolean') return true;
  return false;
}

/** Copies one property. A union key on a mixed object is not assignable (`never`). */
function copyLockedField<T extends object, K extends keyof T>(target: T, source: T, key: K): void {
  target[key] = source[key];
}

/** Paths already stored for a profile-update link. Those inputs stay locked. */
function lockedIntakePaths(metadata: EmployeeIntakeMetadata | null): Set<string> {
  if (metadata?.mode !== 'profile_update' || !metadata.prefill) return new Set();
  const locked = new Set<string>();
  const { prefill } = metadata;
  if (isPrefillFilled(prefill.name)) locked.add('name');
  if (isPrefillFilled(prefill.surname)) locked.add('surname');
  if (isPrefillFilled(prefill.phone)) locked.add('phone');
  if (metadata.prefillEmail?.trim()) locked.add('email');
  for (const [key, value] of Object.entries(prefill.profile ?? {})) {
    if (isPrefillFilled(value)) locked.add(`profile.${key}`);
  }
  for (const [key, value] of Object.entries(prefill.employmentProfile ?? {})) {
    if (isPrefillFilled(value)) locked.add(`employmentProfile.${key}`);
  }
  return locked;
}

function restoreLockedFields(
  values: EmployeeIntakeFormValues,
  defaults: EmployeeIntakeFormValues,
  locked: ReadonlySet<string>,
): EmployeeIntakeFormValues {
  const profile = { ...values.profile };
  const employmentProfile = { ...values.employmentProfile };
  const next: EmployeeIntakeFormValues = { ...values, profile, employmentProfile };
  for (const path of locked) {
    if (path === 'name' || path === 'surname' || path === 'email' || path === 'phone') {
      next[path] = defaults[path];
      continue;
    }
    if (path.startsWith('profile.')) {
      const key = path.slice('profile.'.length) as keyof typeof profile;
      copyLockedField(profile, defaults.profile, key);
      continue;
    }
    if (path.startsWith('employmentProfile.')) {
      const key = path.slice('employmentProfile.'.length) as keyof typeof employmentProfile;
      copyLockedField(employmentProfile, defaults.employmentProfile, key);
    }
  }
  return next;
}

function applyIntakePrefill(
  defaults: EmployeeIntakeFormValues,
  metadata: EmployeeIntakeMetadata,
): EmployeeIntakeFormValues {
  const prefill = metadata.prefill;
  if (!prefill) {
    return { ...defaults, email: metadata.prefillEmail ?? defaults.email };
  }
  return {
    ...defaults,
    name: prefill.name || defaults.name,
    surname: prefill.surname || defaults.surname,
    email: metadata.prefillEmail || defaults.email,
    phone: prefill.phone || defaults.phone,
    photoURL: prefill.photoURL,
    password: '',
    confirmPassword: '',
    profile: {
      ...defaults.profile,
      ...(prefill.profile as EmployeeIntakeFormValues['profile']),
    },
    employmentProfile: {
      ...defaults.employmentProfile,
      ...(prefill.employmentProfile as EmployeeIntakeFormValues['employmentProfile']),
    },
  };
}

function flattenErrorPaths(errors: FieldErrors, prefix = ''): string[] {
  return Object.entries(errors).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    if (!value || typeof value !== 'object') return [];
    if ('message' in value && value.message) return [path];
    return flattenErrorPaths(value as FieldErrors, path);
  });
}

function firstErrorMessage(errors: FieldErrors): string | null {
  const paths = flattenErrorPaths(errors);
  for (const path of paths) {
    const parts = path.split('.');
    let current: unknown = errors;
    for (const part of parts) {
      if (!current || typeof current !== 'object') break;
      current = (current as Record<string, unknown>)[part];
    }
    if (current && typeof current === 'object' && 'message' in current) {
      const message = (current as { message?: unknown }).message;
      if (typeof message === 'string' && message.trim()) return message;
    }
  }
  return null;
}

export function EmployeeIntakeForm() {
  const { t } = useTranslation('screens');
  const { t: tCommon } = useTranslation('common');
  const searchParams = useSearchParams();
  const token = searchParams.get('token')?.trim() ?? '';

  const [metadata, setMetadata] = useState<EmployeeIntakeMetadata | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [completed, setCompleted] = useState<{ signInUrl: string; email: string } | null>(null);
  const draftReadyRef = useRef(false);
  const stepRef = useRef(0);
  const requirePasswordRef = useRef(true);

  const form = useForm<EmployeeIntakeFormValues>({
    resolver: (values, context, options) => {
      const schema = requirePasswordRef.current
        ? employeeIntakeSchema
        : employeeIntakeProfileUpdateSchema;
      return zodResolver(schema)(values, context, options);
    },
    defaultValues: getDefaultEmployeeIntakeValues(),
    mode: 'onChange',
  });

  const emailLocked = Boolean(metadata?.prefillEmail);
  const lockedFields = lockedIntakePaths(metadata);
  const isProfileUpdate = metadata?.mode === 'profile_update';

  useEffect(() => {
    stepRef.current = step;
  }, [step]);

  useEffect(() => {
    if (!token) {
      setLoadError('Missing intake link token. Please use the link from your invitation email.');
      setLoading(false);
      return;
    }

    let cancelled = false;
    draftReadyRef.current = false;
    (async () => {
      try {
        const data = await getIntakeByToken(token);
        if (cancelled) return;
        setMetadata(data);
        requirePasswordRef.current = data.mode !== 'profile_update';
        const defaults = applyIntakePrefill(getDefaultEmployeeIntakeValues(data.prefillEmail), data);
        const locked = lockedIntakePaths(data);
        const draft = readEmployeeIntakeDraft(token);
        if (draft) {
          form.reset(
            restoreLockedFields(
              {
                ...defaults,
                ...draft.values,
                email: data.prefillEmail ?? draft.values.email,
                password: '',
                confirmPassword: '',
                profile: { ...defaults.profile, ...draft.values.profile },
                employmentProfile: {
                  ...defaults.employmentProfile,
                  ...draft.values.employmentProfile,
                },
              },
              defaults,
              locked,
            ),
          );
          setStep(Math.min(draft.step, TOTAL_STEPS - 1));
        } else {
          form.reset(defaults);
        }
        draftReadyRef.current = true;
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Invalid intake link');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token, form]);

  useEffect(() => {
    if (!token || loading) return;

    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    function persist(values: EmployeeIntakeFormValues) {
      if (!draftReadyRef.current) return;
      writeEmployeeIntakeDraft(token, values, stepRef.current);
    }

    persist(form.getValues());
    const subscription = form.watch(() => {
      window.clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        persist(form.getValues());
      }, DRAFT_SAVE_DEBOUNCE_MS);
    });

    return () => {
      window.clearTimeout(timeoutId);
      subscription.unsubscribe();
    };
  }, [token, loading, form]);

  useEffect(() => {
    if (!token || loading || !draftReadyRef.current) return;
    writeEmployeeIntakeDraft(token, form.getValues(), step);
  }, [step, token, loading, form]);

  const validateStep = useCallback(async () => {
    const fields = EMPLOYEE_INTAKE_STEP_FIELDS[step];
    if (!fields?.length) return true;
    return form.trigger(fields as Parameters<typeof form.trigger>[0]);
  }, [form, step]);

  async function handleNext() {
    const valid = await validateStep();
    if (!valid) {
      const firstInvalid = document.querySelector<HTMLElement>('[aria-invalid="true"]');
      firstInvalid?.focus();
      return;
    }
    if (step === 0) {
      const phone = form.getValues('phone');
      const work = form.getValues('employmentProfile.contactNumber');
      if (!work?.trim() && phone?.trim()) {
        form.setValue('employmentProfile.contactNumber', phone.trim());
      }
    }
    setStep((s) => Math.min(s + 1, TOTAL_STEPS - 1));
  }

  function handleBack() {
    setStep((s) => Math.max(s - 1, 0));
  }

  function handleDocumentSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    void uploadDocuments(files);
  }

  async function uploadDocuments(files: File[]) {
    if (!files.length || !token) return;

    for (const file of files) {
      if (file.size > INTAKE_MAX_FILE_BYTES) {
        toast.error(t('pages.intake.fileTooLarge', { name: file.name }));
        continue;
      }
      setUploadingCount((count) => count + 1);
      try {
        const result = await uploadIntakeDocument(token, file);
        const current = form.getValues('documents') ?? [];
        form.setValue('documents', [
          ...current,
          {
            url: result.publicUrl,
            title: file.name,
            mimeType: result.mimeType,
            fileSize: result.fileSize,
          },
        ]);
        toast.success(t('pages.intake.uploaded', { name: file.name }));
      } catch (err) {
        toast.error(err instanceof Error ? err.message : t('pages.intake.uploadFailed', { name: file.name }));
      } finally {
        setUploadingCount((count) => count - 1);
      }
    }
  }

  function removeDocument(index: number) {
    const current = form.getValues('documents') ?? [];
    form.setValue(
      'documents',
      current.filter((_, i) => i !== index),
    );
  }

  async function handleSubmit(values: EmployeeIntakeFormValues) {
    if (!token) return;
    setSubmitting(true);
    try {
      const body = buildCompleteIntakeBody(values);
      const result = await completeIntake(token, body);
      clearEmployeeIntakeDraft(token);
      setCompleted({ signInUrl: result.signInUrl, email: result.user.email });
      toast.success(
        metadata?.mode === 'profile_update'
          ? t('pages.intake.submitUpdated')
          : t('pages.intake.submitSuccess'),
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('pages.intake.submitFailed'));
    } finally {
      setSubmitting(false);
    }
  }

  function handleInvalid(errors: FieldErrors<EmployeeIntakeFormValues>) {
    const paths = flattenErrorPaths(errors);
    const nextStep = Math.min(
      ...paths.map((path) => employeeIntakeStepForFieldPath(path)),
      TOTAL_STEPS - 1,
    );
    if (Number.isFinite(nextStep)) setStep(nextStep);
    toast.error(firstErrorMessage(errors) ?? t('pages.intake.fixErrors'));
    requestAnimationFrame(() => {
      document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    });
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center" aria-busy="true" aria-live="polite">
        <LoadingSpinner />
        <span className="sr-only">{t('pages.intake.loading')}</span>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center" role="status">
        <h1 className="text-xl font-semibold text-foreground">{t('pages.intake.unable')}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{loadError}</p>
        <Button asChild className="mt-6" variant="outline">
          <Link href="/sign-in">{t('pages.intake.goSignIn')}</Link>
        </Button>
      </div>
    );
  }

  if (completed) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center" role="status">
        <h1 className="text-xl font-semibold text-foreground">
          {metadata?.mode === 'profile_update'
            ? t('pages.intake.updated')
            : t('pages.intake.submitted')}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {metadata?.mode === 'profile_update'
            ? t('pages.intake.updatedBody', { email: completed.email })
            : t('pages.intake.submittedBody', { email: completed.email })}
        </p>
      </div>
    );
  }

  const values = form.watch();
  const documents = values.documents ?? [];

  return (
    <div className="relative mx-auto max-w-2xl px-4 py-8 sm:py-12">
      <div className="absolute right-4 top-4 sm:right-0 sm:top-8">
        <LanguageSwitcher id="intake-language" />
      </div>
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">{t('pages.intake.profile')}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {metadata?.organisationName} · {metadata?.branchName}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {metadata
            ? t('pages.intake.expires', {
                date: new Date(metadata.expiresAt).toLocaleDateString(),
              })
            : null}
        </p>
      </div>

      <nav className="mb-6" aria-label={t('pages.intake.stepsNav')}>
        <ol className="flex justify-center gap-2">
          {EMPLOYEE_INTAKE_STEP_KEYS.map((stepKey, i) => {
            const isCurrent = i === step;
            const isComplete = i < step;
            const label = t(`pages.intake.steps.${stepKey}`);
            return (
              <li key={stepKey}>
                <button
                  type="button"
                  aria-current={isCurrent ? 'step' : undefined}
                  aria-label={
                    isCurrent
                      ? t('pages.intake.stepAriaCurrent', { label })
                      : t('pages.intake.stepAria', { label })
                  }
                  disabled={!isComplete && !isCurrent}
                  onClick={() => {
                    if (isComplete) setStep(i);
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    isCurrent
                      ? 'bg-primary text-primary-foreground'
                      : isComplete
                        ? 'bg-primary/20 text-primary'
                        : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {label}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <Form {...form}>
        <form
          onSubmit={(event) => {
            if (step < TOTAL_STEPS - 1) {
              event.preventDefault();
              void handleNext();
              return;
            }
            void form.handleSubmit(handleSubmit, handleInvalid)(event);
          }}
          className="space-y-6"
        >
          {isProfileUpdate ? (
            <p className="text-sm text-muted-foreground">{t('pages.intake.lockedHint')}</p>
          ) : null}
          {step === 0 && (
            <div className="space-y-4 rounded-lg border bg-card p-4 sm:p-6">
              <p className="text-sm text-muted-foreground">
                {isProfileUpdate
                  ? t('pages.intake.accountIntroUpdate')
                  : t('pages.intake.accountIntro')}
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('pages.intake.firstName')} *</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          readOnly={lockedFields.has('name')}
                          className={lockedFields.has('name') ? 'bg-muted' : undefined}
                          placeholder={formPlaceholder(tCommon, 'firstName')}
                          autoComplete="given-name"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="surname"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('pages.intake.surname')} *</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          readOnly={lockedFields.has('surname')}
                          className={lockedFields.has('surname') ? 'bg-muted' : undefined}
                          placeholder={formPlaceholder(tCommon, 'surname')}
                          autoComplete="family-name"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('pages.intake.email')} *</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="email"
                        readOnly={emailLocked}
                        aria-describedby={emailLocked ? 'intake-email-locked' : undefined}
                        className={emailLocked ? 'bg-muted' : undefined}
                        autoComplete="email"
                        placeholder={formPlaceholder(tCommon, 'email')}
                      />
                    </FormControl>
                    <FormMessage />
                    {emailLocked ? (
                      <p id="intake-email-locked" className="text-xs text-muted-foreground">
                        {t('pages.intake.emailLocked')}
                      </p>
                    ) : null}
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('pages.intake.personalPhone')} *</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="tel"
                        readOnly={lockedFields.has('phone')}
                        className={lockedFields.has('phone') ? 'bg-muted' : undefined}
                        autoComplete="tel"
                        placeholder={formPlaceholder(tCommon, 'phone')}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {isProfileUpdate ? null : (
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('pages.intake.password')} *</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="password"
                          autoComplete="new-password"
                          placeholder={t('pages.intake.passwordPlaceholder')}
                        />
                      </FormControl>
                      <FormDescription>{t('pages.intake.passwordHint')}</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="confirmPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('pages.intake.confirmPassword')} *</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="password"
                          autoComplete="new-password"
                          placeholder={t('pages.intake.confirmPasswordPlaceholder')}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              )}
            </div>
          )}

          {step > 0 && (
            <EmployeeIntakeSteps
              step={step}
              form={form}
              values={values}
              documents={documents}
              uploadingCount={uploadingCount}
              onDocumentSelect={handleDocumentSelect}
              onDocumentFiles={uploadDocuments}
              onRemoveDocument={removeDocument}
              lockedFields={lockedFields}
            />
          )}

          <div className="flex justify-between gap-3">
            <Button type="button" variant="cancel" onClick={handleBack} disabled={step === 0}>
              {tCommon('back')}
            </Button>
            {step < TOTAL_STEPS - 1 ? (
              <Button type="button" onClick={handleNext}>
                {tCommon('next')}
              </Button>
            ) : (
              <Button type="submit" disabled={submitting || !values.consentToProcess}>
                {submitting ? t('pages.intake.saving') : t('pages.intake.submit')}
              </Button>
            )}
          </div>
        </form>
      </Form>
    </div>
  );
}
