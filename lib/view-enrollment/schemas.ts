import { z } from 'zod';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export const enrollPeopleWizardSchema = z.object({
  subject: z.string().trim().min(1, 'Subject name is required'),
  employeeCode: z.string().trim().optional().nullable(),
  imageBase64: z.string().min(1, 'A facial photo is required'),
  imageFileName: z.string().optional().nullable(),
  imageSizeLabel: z.string().optional().nullable(),
  viewBranchId: z.string().min(1, 'Select a branch'),
  viewCameraId: z.string().min(1, 'Select a camera'),
});

export type EnrollPeopleWizardValues = z.infer<typeof enrollPeopleWizardSchema>;

export const ENROLL_PEOPLE_STEP_FIELDS: (keyof EnrollPeopleWizardValues)[][] = [
  ['subject', 'employeeCode'],
  ['imageBase64'],
  ['viewBranchId', 'viewCameraId'],
  [],
];

export const ENROLL_PEOPLE_STEP_LABELS = [
  'Subject Details',
  'Photo Upload',
  'Camera & Branch Bind',
  'Review & Confirm',
] as const;

export const ENROLL_PEOPLE_WIZARD_STEPS = ENROLL_PEOPLE_STEP_LABELS.map(
  (label, index) => ({
    id: label.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    label,
    fields: ENROLL_PEOPLE_STEP_FIELDS[index] ?? [],
  })
);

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

export function isAllowedEnrollmentImage(file: File): string | null {
  const type = file.type.toLowerCase();
  if (type !== 'image/jpeg' && type !== 'image/jpg' && type !== 'image/png') {
    return 'Only JPG and PNG images are allowed.';
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return 'Photo must be 5MB or smaller.';
  }
  return null;
}

export { MAX_PHOTO_BYTES };
