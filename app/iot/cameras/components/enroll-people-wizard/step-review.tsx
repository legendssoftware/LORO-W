'use client';

import { useTranslation } from 'react-i18next';
import type { EnrollPeopleWizardValues } from '@/lib/view-enrollment/schemas';
import { buildEnrollmentSubject } from '@/lib/view-enrollment/schemas';

export function StepReview({
  values,
  branchLabel,
  branchFlag,
  cameraLabel,
}: {
  values: EnrollPeopleWizardValues;
  branchLabel: string;
  branchFlag?: string;
  cameraLabel: string;
}) {
  const { t } = useTranslation('screens');
  const subject = buildEnrollmentSubject(values);
  const previewSrc = values.imageBase64
    ? `data:image/jpeg;base64,${values.imageBase64}`
    : null;

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {t('pages.cameras.enroll.review.intro')}
      </p>
      <dl className="space-y-3 rounded-lg border border-border p-4 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">
            {t('pages.cameras.enroll.review.subject')}
          </dt>
          <dd className="text-right font-medium">{subject}</dd>
        </div>
        {values.employeeCode?.trim() ? (
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">
              {t('pages.cameras.enroll.review.employeeCode')}
            </dt>
            <dd className="text-right font-medium">{values.employeeCode.trim()}</dd>
          </div>
        ) : null}
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">
            {t('pages.cameras.enroll.review.branch')}
          </dt>
          <dd className="flex items-center justify-end gap-1.5 text-right font-medium">
            {branchFlag ? (
              <span className="shrink-0 text-base leading-none" aria-hidden>
                {branchFlag}
              </span>
            ) : null}
            {branchLabel || '—'}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">
            {t('pages.cameras.enroll.review.camera')}
          </dt>
          <dd className="text-right font-medium">{cameraLabel || '—'}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">
            {t('pages.cameras.enroll.review.photo')}
          </dt>
          <dd className="text-right font-medium">
            {values.imageFileName ?? (values.imageBase64
              ? t('pages.cameras.enroll.review.attached')
              : '—')}
            {values.imageSizeLabel ? ` (${values.imageSizeLabel})` : ''}
          </dd>
        </div>
      </dl>
      {previewSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={previewSrc}
          alt=""
          className="mx-auto size-28 rounded-lg border border-border object-cover"
        />
      ) : null}
    </div>
  );
}
