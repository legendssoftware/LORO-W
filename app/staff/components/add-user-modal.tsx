'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Form } from '@/components/ui/form';
import { StepFormDialog, useStepForm } from '@/components/step-form';
import {
  useBranches,
  useClients,
  useInviteUserMutation,
  useAllUsers,
} from '@/api/hooks';
import { useApiClient } from '@/api/hooks/use-api-client';
import { patchUser } from '@/api/endpoints/user';
import {
  ADD_USER_WIZARD_STEPS,
  addUserWizardSchema,
  buildInviteFollowUpPatchBody,
  getDefaultAddUserWizardValues,
  normalizePrimaryBranchUid,
  type AddUserWizardValues,
} from '@/lib/user-form';
import { UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { StepBasics } from './add-user-wizard/step-basics';
import { StepAccess } from './add-user-wizard/step-access';
import { StepTargets } from './add-user-wizard/step-targets';
import { StepAssignments } from './add-user-wizard/step-assignments';
import { useTranslation } from 'react-i18next';

export interface AddUserModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddUserModal({ open, onOpenChange }: AddUserModalProps) {
  const { t } = useTranslation('screens');
  const router = useRouter();
  const apiClient = useApiClient();
  const inviteMutation = useInviteUserMutation();

  const { data: branches = [] } = useBranches({ enabled: open });
  const { data: users = [] } = useAllUsers({ enabled: open });
  const { data: clients = [] } = useClients({ enabled: open, limit: 100 });

  const form = useForm<AddUserWizardValues>({
    resolver: zodResolver(addUserWizardSchema),
    defaultValues: getDefaultAddUserWizardValues(),
    mode: 'onChange',
  });
  const nav = useStepForm({ form, steps: ADD_USER_WIZARD_STEPS, mode: 'create' });

  useEffect(() => {
    if (!open) form.reset(getDefaultAddUserWizardValues());
  }, [open, form]);

  async function handleSubmit(values: AddUserWizardValues) {
    const trimmedEmail = values.email.trim();
    if (!values.name.trim() || !values.surname.trim() || !trimmedEmail) {
      toast.error('Name, surname, and email are required.');
      nav.jumpTo(0);
      return;
    }

    const warnings: string[] = [];

    try {
      const branchId = normalizePrimaryBranchUid(values.branchUid ?? null);

      const result = await inviteMutation.mutateAsync({
        name: values.name.trim(),
        surname: values.surname.trim(),
        email: trimmedEmail,
        phone: values.phone?.trim() || undefined,
        accessLevel: values.accessLevel,
        workforceType: values.workforceType,
        role: values.role || values.accessLevel,
        branchId: branchId ?? undefined,
      });

      if (result.warnings?.length) {
        warnings.push(...result.warnings);
      }

      const patchBody = buildInviteFollowUpPatchBody(values);
      const hasPatchFields = Object.keys(patchBody).length > 0;

      if (hasPatchFields) {
        try {
          await patchUser(apiClient, String(result.user.uid), patchBody);
        } catch (patchErr) {
          const patchMessage =
            patchErr instanceof Error
              ? patchErr.message
              : 'Failed to save linked fields';
          warnings.push(
            `Some profile fields could not be saved: ${patchMessage}`
          );
        }
      }

      if (warnings.length > 0) {
        toast.success(
          `User created for ${result.user.email}. Review warnings below.`
        );
        warnings.forEach((warning) => toast.error(warning, { duration: 6000 }));
      } else {
        toast.success(
          hasPatchFields
            ? `User created, invite sent to ${result.user.email}, and profile linked`
            : `Invite sent to ${result.user.email}`
        );
      }

      onOpenChange(false);
      router.push('/staff');
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to create user';
      toast.error(message);
    }
  }

  const isPending = inviteMutation.isPending || form.formState.isSubmitting;

  return (
    <Form {...form}>
      <StepFormDialog
        open={open}
        onOpenChange={onOpenChange}
        icon={UserPlus}
        title={t('chrome.staff.addUser')}
        description="Creates a Clerk account, syncs to LORO, and emails sign-in instructions."
        nav={nav}
        onSubmit={form.handleSubmit(handleSubmit, nav.handleInvalid)}
        isPending={isPending}
        bodyClassName="min-h-[320px]"
      >
        {nav.step === 0 && <StepBasics control={form.control} />}
        {nav.step === 1 && <StepAccess control={form.control} branches={branches} />}
        {nav.step === 2 && <StepTargets control={form.control} />}
        {nav.step === 3 && (
          <StepAssignments
            control={form.control}
            branches={branches}
            users={users}
            clients={clients}
          />
        )}
      </StepFormDialog>
    </Form>
  );
}
