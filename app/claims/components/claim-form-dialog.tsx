'use client';

import { useTranslation } from 'react-i18next';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { FileDropZone } from '@/components/file-drop-zone';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { SearchableOptionListPicker } from '@/components/filters/searchable-filter-comboboxes';
import {
  StepFormDialog,
  StepReviewList,
  useStepNavigation,
  type StepDefinition,
} from '@/components/step-form';
import { useApiClient } from '@/api/hooks/use-api-client';
import {
  useClaimGroups,
  useCreateClaimGroupMutation,
  useCreateClaimMutation,
  useUpdateClaimMutation,
} from '@/api/hooks/use-claims';
import { uploadFile } from '@/api/endpoints/upload';
import {
  CLAIM_CATEGORY_OPTIONS,
  type Claim,
  type UpdateClaimPayload,
} from '@/api/types/claims';
import { ClaimCurrencyField } from '@/app/claims/components/claim-currency-picker-dialog';
import { FolderOpen, Loader2, Plus, Receipt, Tag } from 'lucide-react';
import { getQueryErrorMessage } from '@/lib/api/query-error';

const primaryVioletClass =
  'bg-violet-600 text-white hover:bg-violet-700 focus-visible:ring-violet-500/40 [&_svg]:text-white';

function parseAmountInput(amount: string | number | undefined): string {
  if (amount == null) return '';
  if (typeof amount === 'number') return String(amount);
  const cleaned = amount.replace(/[^\d.,-]/g, '');
  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  if (lastComma > lastDot && lastComma > -1) {
    const parts = cleaned.split(',');
    const intPart = parts.slice(0, -1).join('').replace(/\./g, '');
    const dec = parts[parts.length - 1];
    return `${intPart}.${dec}`;
  }
  if (lastDot > lastComma && lastDot > -1) {
    const parts = cleaned.split('.');
    const intPart = parts.slice(0, -1).join('').replace(/,/g, '');
    const dec = parts[parts.length - 1];
    return `${intPart}.${dec}`;
  }
  return cleaned.replace(/[,.]/g, '');
}

function isValidAmount(amount: string): boolean {
  const num = Number(amount);
  return Number.isFinite(num) && num > 0;
}

/** Create or edit a claim in two steps: details, then a review of what will be saved. */
export function ClaimFormDialog({
  mode,
  claim = null,
  open,
  onOpenChange,
}: {
  mode: 'create' | 'edit';
  claim?: Claim | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation('screens');
  const client = useApiClient();
  const isEdit = mode === 'edit';
  const groupsQuery = useClaimGroups({ enabled: open && (!isEdit || !!claim) });
  const createMutation = useCreateClaimMutation();
  const updateMutation = useUpdateClaimMutation();
  const createGroupMutation = useCreateClaimGroupMutation();

  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('general');
  const [comment, setComment] = useState('');
  const [currency, setCurrency] = useState('ZAR');
  const [folderUid, setFolderUid] = useState<string>('none');
  const [file, setFile] = useState<File | null>(null);
  const [newFolderTitle, setNewFolderTitle] = useState('');
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const steps = useMemo<StepDefinition[]>(
    () => [
      { id: 'details', label: t('stepForm.details') },
      { id: 'review', label: t('stepForm.review') },
    ],
    [t]
  );
  const nav = useStepNavigation({
    steps,
    mode,
    validateStep: (index) => {
      if (index !== 0 || isValidAmount(amount)) return true;
      setSubmitError(isEdit ? 'Enter a valid amount.' : 'Enter a valid amount greater than zero.');
      return false;
    },
  });

  useEffect(() => {
    if (!open) return;
    if (isEdit && claim) {
      setAmount(parseAmountInput(claim.amount));
      setCategory((claim.category as string) || 'general');
      setComment(claim.comments || '');
      setCurrency(claim.currency || 'ZAR');
      setFolderUid(
        claim.claimGroupUid != null && claim.claimGroupUid > 0
          ? String(claim.claimGroupUid)
          : 'none'
      );
    } else {
      setAmount('');
      setCategory('general');
      setComment('');
      setCurrency('ZAR');
      setFolderUid('none');
    }
    setFile(null);
    setNewFolderTitle('');
    setShowNewFolder(false);
    setSubmitError(null);
  }, [open, isEdit, claim]);

  const groups = groupsQuery.data?.groups ?? [];

  const categoryOptions = useMemo(
    () =>
      CLAIM_CATEGORY_OPTIONS.map((c) => ({
        value: c.value,
        label: t(c.labelKey),
        icon: <Tag className="size-4 shrink-0" />,
        searchExtra: `${t(c.labelKey)} ${c.value}`,
      })),
    [t]
  );

  const folderOptions = useMemo(
    () =>
      groups.map((g) => ({
        value: String(g.uid),
        label: g.title,
        icon: <FolderOpen className="size-4 shrink-0" />,
        searchExtra: `${g.title} ${g.uid}`,
      })),
    [groups]
  );

  if (isEdit && !claim) return null;

  async function uploadReceipt(): Promise<string | undefined | null> {
    if (!file) return undefined;
    try {
      return await uploadFile(client, file);
    } catch (err) {
      setSubmitError(getQueryErrorMessage(err, 'Could not upload file'));
      return null;
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    if (!isValidAmount(amount)) {
      setSubmitError(isEdit ? 'Enter a valid amount.' : 'Enter a valid amount greater than zero.');
      nav.jumpTo(0);
      return;
    }
    const num = Number(amount);
    const documentUrl = await uploadReceipt();
    if (documentUrl === null) return;

    if (isEdit && claim) {
      const claimGroupUid = folderUid === 'none' ? null : Number.parseInt(folderUid, 10);
      const body: UpdateClaimPayload = {
        amount: num,
        category,
        comment: comment.trim() || undefined,
        currency,
        claimGroupUid: Number.isNaN(claimGroupUid) ? null : claimGroupUid,
      };
      if (documentUrl) body.documentUrl = documentUrl;
      updateMutation.mutate({ ref: claim.uid, body }, { onSuccess: () => onOpenChange(false) });
      return;
    }

    const claimGroupUid = folderUid !== 'none' ? Number(folderUid) : undefined;
    createMutation.mutate(
      {
        amount: num,
        category,
        comment: comment.trim() || undefined,
        currency,
        documentUrl,
        ...(typeof claimGroupUid === 'number' && !Number.isNaN(claimGroupUid) && claimGroupUid > 0
          ? { claimGroupUid }
          : {}),
      },
      {
        onSuccess: () => {
          void groupsQuery.refetch();
          // Folder drafts keep the dialog open so several receipts can be added in a row.
          if (folderUid !== 'none') {
            setAmount('');
            setComment('');
            setFile(null);
            setSubmitError(null);
            nav.reset();
            return;
          }
          onOpenChange(false);
        },
      }
    );
  }

  function handleCreateFolder() {
    const title = newFolderTitle.trim();
    if (!title) return;
    createGroupMutation.mutate(
      { title, kind: 'other' },
      {
        onSuccess: () => {
          setShowNewFolder(false);
          setNewFolderTitle('');
          void groupsQuery.refetch();
        },
      }
    );
  }

  const isPending = isEdit ? updateMutation.isPending : createMutation.isPending;
  const categoryLabel = categoryOptions.find((o) => o.value === category)?.label ?? category;
  const folderLabel =
    folderUid === 'none'
      ? t('claims.noFolderOption')
      : (folderOptions.find((o) => o.value === folderUid)?.label ?? folderUid);
  const submitLabel = isEdit
    ? t('actions.save')
    : folderUid !== 'none'
      ? t('claims.addToFolder')
      : t('claims.submitClaim');

  return (
    <StepFormDialog
      open={open}
      onOpenChange={onOpenChange}
      icon={Receipt}
      title={isEdit ? t('claims.editClaim') : t('claims.newClaim')}
      nav={nav}
      onSubmit={(e) => void handleSubmit(e)}
      isPending={isPending}
      submitLabel={submitLabel}
      contentClassName="sm:max-w-lg"
    >
      <div className="space-y-4">
        {nav.step === 0 && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="claim-amount">{t('claims.amount')}</Label>
                <Input
                  id="claim-amount"
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder={t('claims.amountPlaceholder')}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t('claims.currency')}</Label>
                <ClaimCurrencyField value={currency} onChange={setCurrency} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>{t('claims.category')}</Label>
              <SearchableOptionListPicker
                selectedValue={category}
                onValueChange={setCategory}
                options={categoryOptions}
                includeAllOption={false}
                searchPlaceholder="Search category…"
                emptyMessage={t('claims.noCategory')}
                triggerIcon={<Tag className="size-4 shrink-0" />}
                triggerClassName="h-9 w-full"
              />
            </div>
            <div className="space-y-1.5">
              <Label>{isEdit ? t('claims.folder') : t('claims.folderOptional')}</Label>
              <div className="flex gap-2">
                <SearchableOptionListPicker
                  selectedValue={folderUid}
                  onValueChange={setFolderUid}
                  options={folderOptions}
                  allOptionValue="none"
                  placeholderLabelWhenAll={t('claims.noFolderOption')}
                  searchPlaceholder="Search folders…"
                  emptyMessage={t('claims.noFolderFound')}
                  triggerIcon={<FolderOpen className="size-4 shrink-0" />}
                  triggerClassName="h-9 min-w-0 flex-1"
                />
                {!isEdit && (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-9 shrink-0"
                    onClick={() => setShowNewFolder((v) => !v)}
                    title={t('claims.newFolder')}
                  >
                    <Plus className="size-4" />
                  </Button>
                )}
              </div>
              {!isEdit && showNewFolder ? (
                <div className="flex gap-2 pt-1">
                  <Input
                    placeholder={t('claims.folderName')}
                    value={newFolderTitle}
                    onChange={(e) => setNewFolderTitle(e.target.value)}
                  />
                  <Button
                    type="button"
                    size="sm"
                    className={primaryVioletClass}
                    disabled={createGroupMutation.isPending || !newFolderTitle.trim()}
                    onClick={handleCreateFolder}
                  >
                    {createGroupMutation.isPending ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      t('actions.create')
                    )}
                  </Button>
                </div>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="claim-comment">{t('claims.notes')}</Label>
              <Textarea
                id="claim-comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={4}
                className="min-h-[100px]"
                placeholder={t('claims.describe')}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="claim-file">
                {isEdit ? t('claims.replaceReceipt') : t('claims.receiptOptional')}
              </Label>
              <FileDropZone accept="image/*,.pdf" onFiles={([dropped]) => setFile(dropped)}>
                <Input
                  id="claim-file"
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
              </FileDropZone>
            </div>
          </>
        )}
        {nav.step === 1 && (
          <StepReviewList
            items={[
              { label: t('claims.amount'), value: amount ? `${currency} ${amount}` : null },
              { label: t('claims.category'), value: categoryLabel },
              { label: isEdit ? t('claims.folder') : t('claims.folderOptional'), value: folderLabel },
              { label: t('claims.notes'), value: comment.trim() || null },
              {
                label: isEdit ? t('claims.replaceReceipt') : t('claims.receiptOptional'),
                value: file?.name ?? null,
              },
            ]}
          />
        )}
        {!isEdit && folderUid !== 'none' ? (
          <p className="rounded-md border border-violet-200 bg-violet-50 px-3 py-2 text-xs text-violet-900 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-200">
            {t('claims.folderDraftHint')}
          </p>
        ) : null}
        {submitError ? <p className="text-sm text-destructive">{submitError}</p> : null}
      </div>
    </StepFormDialog>
  );
}
