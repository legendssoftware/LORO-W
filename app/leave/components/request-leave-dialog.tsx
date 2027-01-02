'use client';

import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Baby,
  CalendarDays,
  Check,
  Clock,
  FileText,
  Gift,
  GraduationCap,
  Heart,
  ImageIcon,
  MessageSquare,
  Sunrise,
  Sunset,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { uploadFile } from '@/api/endpoints/upload';
import { useApiClient } from '@/api/hooks';
import { useCreateLeaveMutation } from '@/api/hooks/use-leaves';
import { IconField, IconTextarea } from '@/components/icon-field';
import {
  FormDateButton,
  FormOptionPicker,
  StepFormDialog,
  StepReviewList,
  formOptionIcon,
  useStepNavigation,
  type StepDefinition,
} from '@/components/step-form';
import { Button } from '@/components/ui/button';
import { FileDropZone } from '@/components/file-drop-zone';
import { Input } from '@/components/ui/input';
import { parseFlexibleDate } from '@/lib/user-form/date-input';

const LEAVE_DOCUMENT_ACCEPT =
  '.pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const LEAVE_ATTACHMENT_ACCEPT = `image/*,${LEAVE_DOCUMENT_ACCEPT}`;

const LEAVE_TYPES = [
  { value: 'ANNUAL', icon: CalendarDays },
  { value: 'SICK', icon: Heart },
  { value: 'UNPAID', icon: User },
  { value: 'MATERNITY', icon: Baby },
  { value: 'PATERNITY', icon: Users },
  { value: 'COMPENSATORY', icon: Gift },
  { value: 'BEREAVEMENT', icon: AlertTriangle },
  { value: 'STUDY', icon: GraduationCap },
] as const;

const HALF_PERIODS = [
  { value: 'FIRST_HALF', icon: Sunrise },
  { value: 'SECOND_HALF', icon: Sunset },
] as const;

type HalfPeriod = (typeof HALF_PERIODS)[number]['value'];

const EMPTY_FORM = {
  leaveType: 'ANNUAL',
  startDate: '',
  endDate: '',
  isHalfDay: false,
  halfDayPeriod: '' as HalfPeriod | '',
  isPaid: false,
  paidAmount: '',
  motivation: '',
};

function dayCount(start: string, end: string): number {
  const from = parseFlexibleDate(start);
  const to = parseFlexibleDate(end);
  if (!from || !to) return 1;
  const days = Math.round((to.getTime() - from.getTime()) / 86_400_000) + 1;
  return Math.max(1, days);
}

function sameDay(start: string, end: string): boolean {
  return Boolean(start && end && start === end);
}

/** Request leave in two steps: details, then review. Fields match the mobile leave application. */
export function RequestLeaveDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation('screens');
  const client = useApiClient();
  const createMutation = useCreateLeaveMutation();
  const [form, setForm] = useState(EMPTY_FORM);
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const documentInputRef = useRef<HTMLInputElement | null>(null);

  const hasDates = Boolean(form.startDate && form.endDate);
  const singleDay = sameDay(form.startDate, form.endDate);
  const startDate = parseFlexibleDate(form.startDate);
  const endDate = parseFlexibleDate(form.endDate);

  const steps = useMemo<StepDefinition[]>(
    () => [
      { id: 'details', label: t('stepForm.details') },
      { id: 'review', label: t('stepForm.review') },
    ],
    [t]
  );

  function datesAreValid(): boolean {
    if (!hasDates) {
      toast.error(t('leave.datesRequired'));
      return false;
    }
    if (form.startDate > form.endDate) {
      toast.error(t('leave.startBeforeEnd'));
      return false;
    }
    if (form.isHalfDay && singleDay && !form.halfDayPeriod) {
      toast.error(t('leave.halfDayPeriodRequired'));
      return false;
    }
    return true;
  }

  const nav = useStepNavigation({
    steps,
    validateStep: (index) => {
      if (index !== 0) return true;
      return datesAreValid();
    },
  });

  const leaveTypeLabel = (value: string) => t(`leave.types.${value}`, { defaultValue: value });
  const yesNo = (value: boolean) => (value ? t('leave.yes') : t('leave.no'));
  const periodLabel = (value: string) =>
    value === 'FIRST_HALF' ? t('leave.firstHalf') : value === 'SECOND_HALF' ? t('leave.secondHalf') : '';

  function applyDates(startDateNext: string, endDateNext: string) {
    const single = sameDay(startDateNext, endDateNext);
    setForm((current) => ({
      ...current,
      startDate: startDateNext,
      endDate: endDateNext,
      isHalfDay: single ? current.isHalfDay : false,
      halfDayPeriod: single ? current.halfDayPeriod : '',
    }));
  }

  function addFiles(list: FileList | readonly File[] | null) {
    if (!list?.length) return;
    setFiles((current) => [...current, ...Array.from(list)]);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!datesAreValid()) {
      nav.jumpTo(0);
      return;
    }
    const halfDay = form.isHalfDay && singleDay;
    const paidAmount = form.paidAmount.trim() ? Number(form.paidAmount) : undefined;
    if (form.isPaid && paidAmount != null && Number.isNaN(paidAmount)) {
      toast.error(t('leave.paidAmount'));
      nav.jumpTo(0);
      return;
    }
    setUploading(true);
    try {
      const attachments: string[] = [];
      for (const file of files) {
        attachments.push(await uploadFile(client, file));
      }
      await createMutation.mutateAsync({
        leaveType: form.leaveType,
        startDate: form.startDate,
        endDate: form.endDate,
        duration: halfDay ? 0.5 : dayCount(form.startDate, form.endDate),
        motivation: form.motivation.trim() || undefined,
        isHalfDay: halfDay,
        halfDayPeriod: halfDay && form.halfDayPeriod ? form.halfDayPeriod : undefined,
        attachments: attachments.length > 0 ? attachments : undefined,
        isPublicHoliday: false,
        isPaid: form.isPaid,
        paidAmount: form.isPaid ? paidAmount : undefined,
      });
      toast.success(t('leave.requested'));
      setForm(EMPTY_FORM);
      setFiles([]);
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('leave.couldNotRequest'));
    } finally {
      setUploading(false);
    }
  }

  const pending = createMutation.isPending || uploading;
  const yesNoOptions = [
    { value: 'yes', label: t('leave.yes'), icon: formOptionIcon(Check) },
    { value: 'no', label: t('leave.no'), icon: formOptionIcon(X) },
  ];

  return (
    <StepFormDialog
      open={open}
      onOpenChange={onOpenChange}
      icon={CalendarDays}
      title={t('leave.request')}
      nav={nav}
      onSubmit={(event) => void submit(event)}
      isPending={pending}
      submitLabel={t('actions.submit')}
      contentClassName="sm:max-w-xl"
    >
      {nav.step === 0 && (
        <div className="grid gap-3">
          <IconField icon={CalendarDays} label={t('leave.type')}>
            <FormOptionPicker
              value={form.leaveType}
              onValueChange={(value) => setForm((current) => ({ ...current, leaveType: value }))}
              placeholder={t('leave.chooseType')}
              searchPlaceholder={t('leave.chooseType')}
              options={LEAVE_TYPES.map((item) => ({
                value: item.value,
                label: leaveTypeLabel(item.value),
                icon: formOptionIcon(item.icon),
              }))}
            />
          </IconField>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex min-w-0 flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">{t('leave.start')}</span>
              <FormDateButton
                value={form.startDate}
                toDate={endDate}
                aria-label={t('leave.startDate')}
                onChange={(next) => {
                  const start = next ?? '';
                  const end = form.endDate && start && start > form.endDate ? start : form.endDate;
                  applyDates(start, end);
                }}
              />
            </label>
            <label className="flex min-w-0 flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">{t('leave.end')}</span>
              <FormDateButton
                value={form.endDate}
                fromDate={startDate}
                aria-label={t('leave.endDate')}
                onChange={(next) => {
                  const end = next ?? '';
                  const start = form.startDate && end && end < form.startDate ? end : form.startDate;
                  applyDates(start, end);
                }}
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <IconField icon={Clock} label={t('leave.halfDay')}>
              <FormOptionPicker
                value={form.isHalfDay ? 'yes' : 'no'}
                onValueChange={(value) =>
                  setForm((current) => ({
                    ...current,
                    isHalfDay: value === 'yes',
                    halfDayPeriod: value === 'yes' ? current.halfDayPeriod : '',
                  }))
                }
                placeholder={t('leave.halfDay')}
                options={yesNoOptions}
              />
            </IconField>
            <IconField icon={Wallet} label={t('leave.paid')}>
              <FormOptionPicker
                value={form.isPaid ? 'yes' : 'no'}
                onValueChange={(value) =>
                  setForm((current) => ({
                    ...current,
                    isPaid: value === 'yes',
                    paidAmount: value === 'yes' ? current.paidAmount : '',
                  }))
                }
                placeholder={t('leave.paid')}
                options={yesNoOptions}
              />
            </IconField>
          </div>
          {form.isHalfDay && singleDay ? (
            <IconField icon={Sunrise} label={t('leave.halfDayPeriod')}>
              <FormOptionPicker
                value={form.halfDayPeriod}
                onValueChange={(value) =>
                  setForm((current) => ({ ...current, halfDayPeriod: value as HalfPeriod }))
                }
                placeholder={t('leave.halfDayPeriod')}
                options={HALF_PERIODS.map((item) => ({
                  value: item.value,
                  label: periodLabel(item.value),
                  icon: formOptionIcon(item.icon),
                }))}
              />
            </IconField>
          ) : null}
          {form.isPaid ? (
            <IconField icon={Wallet} label={t('leave.paidAmount')}>
              <div className="relative">
                <Wallet className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input
                  value={form.paidAmount}
                  inputMode="decimal"
                  placeholder="0.00"
                  className="pl-8"
                  onChange={(event) =>
                    setForm((current) => ({ ...current, paidAmount: event.target.value }))
                  }
                />
              </div>
            </IconField>
          ) : null}
          <FileDropZone
            multiple
            accept={LEAVE_ATTACHMENT_ACCEPT}
            onFiles={addFiles}
            className="flex min-w-0 flex-col gap-1.5 text-sm"
          >
            <span className="font-medium text-foreground">{t('leave.attachments')}</span>
            <div className="flex flex-wrap gap-2">
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                className="sr-only"
                aria-label={t('leave.addImage')}
                onChange={(event) => {
                  addFiles(event.target.files);
                  event.target.value = '';
                }}
              />
              <input
                ref={documentInputRef}
                type="file"
                accept={LEAVE_DOCUMENT_ACCEPT}
                className="sr-only"
                aria-label={t('leave.addDocument')}
                onChange={(event) => {
                  addFiles(event.target.files);
                  event.target.value = '';
                }}
              />
              <Button
                type="button"
                variant="outline"
                className="h-9 gap-2"
                onClick={() => imageInputRef.current?.click()}
              >
                <ImageIcon className="size-4" aria-hidden />
                {t('leave.addImage')}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-9 gap-2"
                onClick={() => documentInputRef.current?.click()}
              >
                <FileText className="size-4" aria-hidden />
                {t('leave.addDocument')}
              </Button>
            </div>
            {files.length > 0 ? (
              <ul className="flex flex-col gap-1">
                {files.map((file, index) => (
                  <li
                    key={`${file.name}-${index}`}
                    className="flex items-center justify-between gap-2 rounded-md border px-2 py-1 text-sm"
                  >
                    <span className="min-w-0 truncate">{file.name}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-7 shrink-0"
                      aria-label={t('actions.delete')}
                      onClick={() => setFiles((current) => current.filter((_, item) => item !== index))}
                    >
                      <X className="size-4 text-red-500" aria-hidden />
                    </Button>
                  </li>
                ))}
              </ul>
            ) : null}
          </FileDropZone>
          <IconField icon={MessageSquare} label={t('leave.motivation')}>
            <IconTextarea
              icon={MessageSquare}
              value={form.motivation}
              placeholder={t('leave.motivationPlaceholder')}
              className="min-h-32"
              onChange={(event) => setForm((current) => ({ ...current, motivation: event.target.value }))}
            />
          </IconField>
        </div>
      )}
      {nav.step === 1 && (
        <StepReviewList
          items={[
            { label: t('leave.type'), value: leaveTypeLabel(form.leaveType) },
            { label: t('leave.start'), value: form.startDate || null },
            { label: t('leave.end'), value: form.endDate || null },
            { label: t('leave.halfDay'), value: yesNo(form.isHalfDay && singleDay) },
            ...(form.isHalfDay && singleDay
              ? [{ label: t('leave.halfDayPeriod'), value: periodLabel(form.halfDayPeriod) || null }]
              : []),
            { label: t('leave.paid'), value: yesNo(form.isPaid) },
            ...(form.isPaid
              ? [{ label: t('leave.paidAmount'), value: form.paidAmount.trim() || null }]
              : []),
            {
              label: t('leave.attachments'),
              value: files.length > 0 ? files.map((file) => file.name).join(', ') : null,
            },
            { label: t('leave.motivation'), value: form.motivation.trim() || null },
          ]}
        />
      )}
    </StepFormDialog>
  );
}
