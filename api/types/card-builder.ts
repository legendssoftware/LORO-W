export interface CardActionSetting {
  id: 'save' | 'call' | 'email' | 'whatsapp' | 'website' | 'share';
  label: string;
  enabled: boolean;
}

export interface CardDesign {
  layout: string;
  primaryColor: string;
  secondaryColor: string;
  textColor: string;
  backgroundColor: string;
  accentColor: string;
  fontFamily: string;
  fontSize: number;
  radius: number;
  shadow: number;
  pattern: string;
  backgroundType: string;
  backgroundPosition: number;
  showSaveContact: boolean;
  actions: CardActionSetting[];
}

export interface DigitalCardField {
  uid: number;
  fieldType: string;
  label: string;
  value: string;
  sortOrder: number;
  isVisible: boolean;
}

export interface DigitalCardLink {
  uid: number;
  platform: string;
  label: string;
  url: string;
  sortOrder: number;
}

export interface DigitalCardExtras {
  description: string;
  hours: string;
  services: string;
  companyDescription: string;
  extraLink: string;
}

export interface CardEmployeeView {
  division: string;
  employeeNumber: string;
  dateOfEmployment: string;
  yearsOfService: string;
  yearsSince: string;
  bloodType: string;
  employmentStatus: string;
  organisationName: string;
}

export interface DigitalCardView {
  uid: number;
  kind: string;
  name: string;
  slug: string;
  isPublished: boolean;
  publicUrl: string;
  ownerClerkUserId: string;
  createdByClerkUserId: string;
  design: CardDesign;
  fields: DigitalCardField[];
  links: DigitalCardLink[];
  assets: { profile: string | null; companyLogo: string | null; background: string | null };
  extras: DigitalCardExtras;
  branchName?: string;
  employee?: CardEmployeeView;
  qrDataUrl?: string;
  updatedAt: string;
}

export interface OrganisationCardStyle extends CardDesign {
  uid: number;
  organisationUid: string;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface PublicLeadPayload {
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  jobTitle?: string;
  note?: string;
  website?: string;
}

export const CARD_LAYOUTS = ['standard'] as const;

export const CARD_FONTS = ['Urbanist', 'Sans', 'Serif', 'Mono'] as const;
export const CARD_PATTERNS = ['None', 'Lines', 'Dots'] as const;

export const LINK_PLATFORMS = [
  'linkedin',
  'facebook',
  'instagram',
  'x',
  'whatsapp',
  'wechat',
  'telegram',
  'youtube',
  'tiktok',
  'github',
  'custom',
] as const;
