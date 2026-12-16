import { z } from 'zod';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

/** Localized validation messages injected by the caller (keeps this module free of i18n). */
export interface EnrollPeopleValidationMessages {
  subjectRequired: string;
  photoRequired: string;
  branchRequired: string;
  cameraRequired: string;
}

export function createEnrollPeopleWizardSchema(
  messages: EnrollPeopleValidationMessages
) {
  return z.object({
    subject: z.string().trim().min(1, messages.subjectRequired),
    employeeCode: z.string().trim().optional().nullable(),
    imageBase64: z.string().min(1, messages.photoRequired),
    imageFileName: z.string().optional().nullable(),
    imageSizeLabel: z.string().optional().nullable(),
    viewBranchId: z.string().min(1, messages.branchRequired),
    viewCameraId: z.string().min(1, messages.cameraRequired),
  });
}

export type EnrollPeopleWizardValues = z.infer<
  ReturnType<typeof createEnrollPeopleWizardSchema>
>;

export const ENROLL_PEOPLE_STEP_FIELDS: (keyof EnrollPeopleWizardValues)[][] = [
  ['subject', 'employeeCode'],
  ['imageBase64'],
  ['viewBranchId', 'viewCameraId'],
  [],
];

export const ENROLL_PEOPLE_STEP_IDS = ['subject', 'photo', 'bind', 'review'] as const;

export type EnrollPeopleStepId = (typeof ENROLL_PEOPLE_STEP_IDS)[number];

/** Builds wizard steps with caller-supplied (localized) labels. */
export function buildEnrollPeopleWizardSteps(
  labels: Record<EnrollPeopleStepId, string>
) {
  return ENROLL_PEOPLE_STEP_IDS.map((id, index) => ({
    id,
    label: labels[id],
    fields: ENROLL_PEOPLE_STEP_FIELDS[index] ?? [],
  }));
}

export function getDefaultEnrollPeopleWizardValues(
  defaults?: Partial<EnrollPeopleWizardValues>
): EnrollPeopleWizardValues {
  return {
    subject: '',
    employeeCode: null,
    imageBase64: '',
    imageFileName: null,
    imageSizeLabel: null,
    viewBranchId: defaults?.viewBranchId ?? '',
    viewCameraId: defaults?.viewCameraId ?? '',
  };
}

/** Subject sent to the edge agent; appends employee code when present. */
export function buildEnrollmentSubject(values: EnrollPeopleWizardValues): string {
  const name = values.subject.trim();
  const code = values.employeeCode?.trim();
  if (!code) return name;
  return `${name} (${code})`;
}

export function formatImageSizeLabel(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export type EnrollmentImageError = 'type' | 'size';

/** Returns an error code (mapped to localized copy by the caller) or null when the file is acceptable. */
export function isAllowedEnrollmentImage(file: File): EnrollmentImageError | null {
  const type = file.type.toLowerCase();
  if (type !== 'image/jpeg' && type !== 'image/jpg' && type !== 'image/png') {
    return 'type';
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return 'size';
  }
  return null;
}

export { MAX_PHOTO_BYTES };
