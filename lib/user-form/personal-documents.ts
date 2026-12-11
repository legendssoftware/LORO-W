export const PERSONAL_DOCUMENT_SLOTS = [
  { id: 'national_id', docType: 'identification' },
  { id: 'passport', docType: 'identification' },
  { id: 'drivers_licence', docType: 'identification' },
  { id: 'bank_statement', docType: 'financial' },
  { id: 'tax_certificate', docType: 'financial' },
  { id: 'proof_of_address', docType: 'hr_document' },
  { id: 'medical_aid_card', docType: 'hr_document' },
  { id: 'qualification', docType: 'certificate' },
  { id: 'employment_contract', docType: 'contract' },
  { id: 'other', docType: 'other' },
] as const;

export type PersonalDocumentSlotId = (typeof PERSONAL_DOCUMENT_SLOTS)[number]['id'];

export type PersonalDocumentRecord = {
  uid: number;
  title?: string | null;
  url?: string | null;
  metadata?: Record<string, unknown> | null;
};

const SLOT_IDS = new Set<string>(PERSONAL_DOCUMENT_SLOTS.map((slot) => slot.id));

/** Match an intake file title to a personal-document slot. */
export function inferPersonalDocumentSlot(title: string): PersonalDocumentSlotId | null {
  const text = title.toLowerCase();
  if (text.includes('passport')) return 'passport';
  if (text.includes('driver') || text.includes('licence') || text.includes('license')) {
    return 'drivers_licence';
  }
  if (text.includes('bank')) return 'bank_statement';
  if (text.includes('tax')) return 'tax_certificate';
  if (text.includes('address')) return 'proof_of_address';
  if (text.includes('medical')) return 'medical_aid_card';
  if (text.includes('qualification') || text.includes('certificate') || text.includes('degree')) {
    return 'qualification';
  }
  if (text.includes('contract')) return 'employment_contract';
  if (/\b(id|identity|national)\b/.test(text)) return 'national_id';
  return null;
}

/**
 * A file fills a personal-document slot when it was filed as one, or when an
 * employee-intake upload title matches a slot. Other library files stay out.
 */
export function personalDocumentSlotId(
  doc: Pick<PersonalDocumentRecord, 'title' | 'metadata'>,
): PersonalDocumentSlotId | null {
  const typed = doc.metadata?.personalDocumentType;
  if (typeof typed === 'string' && SLOT_IDS.has(typed)) {
    return typed as PersonalDocumentSlotId;
  }
  if (doc.metadata?.source === 'employee-intake') {
    return inferPersonalDocumentSlot(doc.title ?? '');
  }
  return null;
}

export function slotDocType(slotId: PersonalDocumentSlotId): string {
  return PERSONAL_DOCUMENT_SLOTS.find((slot) => slot.id === slotId)?.docType ?? 'other';
}
