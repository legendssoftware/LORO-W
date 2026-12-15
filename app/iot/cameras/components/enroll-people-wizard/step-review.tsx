'use client';

import type { EnrollPeopleWizardValues } from '@/lib/view-enrollment/schemas';
import { buildEnrollmentSubject } from '@/lib/view-enrollment/schemas';

export function StepReview({
  values,
  branchLabel,
  cameraLabel,
}: {
  values: EnrollPeopleWizardValues;
  branchLabel: string;
  cameraLabel: string;
}) {
  const subject = buildEnrollmentSubject(values);
  const previewSrc = values.imageBase64
    ? `data:image/jpeg;base64,${values.imageBase64}`
    : null;

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Confirm details. Queuing enroll will send this job to the branch edge
        agent for local CompreFace.
      </p>
      <dl className="space-y-3 rounded-lg border border-border p-4 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Subject</dt>
          <dd className="text-right font-medium">{subject}</dd>
        </div>
        {values.employeeCode?.trim() ? (
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Employee code</dt>
            <dd className="text-right font-medium">{values.employeeCode.trim()}</dd>
          </div>
        ) : null}
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Branch</dt>
          <dd className="text-right font-medium">{branchLabel || '—'}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Camera</dt>
          <dd className="text-right font-medium">{cameraLabel || '—'}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Photo</dt>
          <dd className="text-right font-medium">
            {values.imageFileName ?? (values.imageBase64 ? 'Attached' : '—')}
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
