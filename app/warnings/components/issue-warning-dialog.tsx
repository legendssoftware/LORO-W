'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, UserRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import type { UserListItem } from '@/api/endpoints/user';
import { useCreateWarningMutation } from '@/api/hooks/use-warnings';
import type { WarningSeverity } from '@/api/types/warnings';
import { IconField, IconInput } from '@/components/icon-field';
import {
  FormDateButton,
  FormOptionPicker,
  StepFormDialog,
  StepReviewList,
  formOptionIcon,
  useStepNavigation,
  type StepDefinition,
} from '@/components/step-form';
import { filterGlyphNode } from '@/lib/filter-glyphs';

const SEVERITIES: WarningSeverity[] = ['LOW', 'MEDIUM', 'HIGH'];

const EMPTY_FORM = {
  recipientClerkId: '',
  reason: '',
  severity: 'MEDIUM' as WarningSeverity,
  expiresAt: '',
};

function userLabel(user: UserListItem): string {
  return [user.name, user.surname].filter(Boolean).join(' ') || user.email || String(user.uid);
}

/** Issue a staff warning in two steps: details, then review. */
export function IssueWarningDialog({
  open,
  onOpenChange,
  users,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  users: UserListItem[];
}) {
  const { t } = useTranslation('screens');
  const createMutation = useCreateWarningMutation(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const recipients = useMemo(() => users.filter((user) => user.clerkUserId), [users]);

  function isComplete(): boolean {
    return Boolean(form.recipientClerkId && form.reason.trim() && form.expiresAt);
  }

  const steps = useMemo<StepDefinition[]>(
    () => [
      { id: 'details', label: t('stepForm.details') },
      { id: 'review', label: t('stepForm.review') },
    ],
    [t]
  );
  const nav = useStepNavigation({
    steps,
    validateStep: (index) => {
      if (index !== 0 || isComplete()) return true;
      toast.error(t('warnings.requiredFields'));
      return false;
    },
  });

  const severityLabel = (value: string) => t(`warnings.severity.${value}`, { defaultValue: value });
  const recipient = recipients.find((user) => user.clerkUserId === form.recipientClerkId);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!isComplete()) {
      toast.error(t('warnings.requiredFields'));
      nav.jumpTo(0);
      return;
    }
    try {
      await createMutation.mutateAsync({
        recipientClerkId: form.recipientClerkId,
        reason: form.reason.trim(),
        severity: form.severity,
        expiresAt: new Date(form.expiresAt).toISOString(),
      });
      setForm(EMPTY_FORM);
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('warnings.couldNotIssue'));
    }
  }

  return (
    <StepFormDialog
      open={open}
      onOpenChange={onOpenChange}
      icon={AlertTriangle}
      title={t('warnings.issueWarning')}
      nav={nav}
      onSubmit={(event) => void submit(event)}
      isPending={createMutation.isPending}
      contentClassName="sm:max-w-lg"
    >
      {nav.step === 0 && (
        <div className="grid gap-3">
          <IconField icon={UserRound} label={t('forms.warnings.person')}>
            <FormOptionPicker
              value={form.recipientClerkId}
              onValueChange={(value) => setForm((current) => ({ ...current, recipientClerkId: value }))}
              placeholder={t('forms.warnings.personPlaceholder')}
              searchPlaceholder={t('forms.warnings.personPlaceholder')}
              options={recipients.map((user) => ({
                value: user.clerkUserId!,
                label: userLabel(user),
                icon: formOptionIcon(UserRound),
              }))}
            />
          </IconField>
          <IconField icon={AlertTriangle} label={t('forms.warnings.severity')}>
            <FormOptionPicker
              value={form.severity}
              onValueChange={(value) =>
                setForm((current) => ({ ...current, severity: value as WarningSeverity }))
              }
              placeholder={t('forms.warnings.severityPlaceholder')}
              options={SEVERITIES.map((item) => ({
                value: item,
                label: severityLabel(item),
                icon: filterGlyphNode(item, 'warning-severity'),
              }))}
            />
          </IconField>
          <IconField icon={AlertTriangle} label={t('forms.warnings.reason')}>
            <IconInput
              icon={AlertTriangle}
              value={form.reason}
              placeholder={t('forms.warnings.reasonPlaceholder')}
              onChange={(event) => setForm((current) => ({ ...current, reason: event.target.value }))}
            />
          </IconField>
          <label className="flex min-w-0 flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">{t('forms.warnings.expires')}</span>
            <FormDateButton
              value={form.expiresAt}
              aria-label={t('forms.warnings.expiryDate')}
              onChange={(next) => setForm((current) => ({ ...current, expiresAt: next ?? '' }))}
            />
          </label>
        </div>
      )}
      {nav.step === 1 && (
        <StepReviewList
          items={[
            { label: t('forms.warnings.person'), value: recipient ? userLabel(recipient) : null },
            { label: t('forms.warnings.severity'), value: severityLabel(form.severity) },
            { label: t('forms.warnings.reason'), value: form.reason.trim() || null },
            { label: t('forms.warnings.expires'), value: form.expiresAt || null },
          ]}
        />
      )}
    </StepFormDialog>
  );
}
