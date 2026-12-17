import { z } from 'zod';
import { FORM_PLACEHOLDERS } from '@/lib/form-placeholders';
import type { DatePickerPreset } from './date-input';

const optionalString = z.string().optional().nullable();
const optionalNumber = z.union([z.number(), z.null()]).optional();
const optionalBoolean = z.boolean().optional().nullable();

export type PersonnelFieldKind = 'text' | 'date' | 'number' | 'tel' | 'select';

export type PersonnelSelectOption = {
  value: string;
  label: string;
};

export type PersonnelFieldSpec = {
  name: string;
  label: string;
  kind: PersonnelFieldKind;
  placeholder?: string;
  options?: PersonnelSelectOption[];
  datePreset?: DatePickerPreset;
  /** When true on a select, coerce option values to numbers for the form/API. */
  valueAsNumber?: boolean;
};

export const GENDER_OPTIONS: PersonnelSelectOption[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
];

export const COUNTRY_OPTIONS: PersonnelSelectOption[] = [
  { value: 'South Africa', label: 'South Africa' },
  { value: 'Namibia', label: 'Namibia' },
  { value: 'Botswana', label: 'Botswana' },
  { value: 'Zimbabwe', label: 'Zimbabwe' },
  { value: 'Lesotho', label: 'Lesotho' },
  { value: 'Eswatini', label: 'Eswatini' },
  { value: 'Mozambique', label: 'Mozambique' },
  { value: 'Zambia', label: 'Zambia' },
  { value: 'Malawi', label: 'Malawi' },
  { value: 'United Kingdom', label: 'United Kingdom' },
  { value: 'Other', label: 'Other' },
];

export const SA_PROVINCE_OPTIONS: PersonnelSelectOption[] = [
  { value: 'Eastern Cape', label: 'Eastern Cape' },
  { value: 'Free State', label: 'Free State' },
  { value: 'Gauteng', label: 'Gauteng' },
  { value: 'KwaZulu-Natal', label: 'KwaZulu-Natal' },
  { value: 'Limpopo', label: 'Limpopo' },
  { value: 'Mpumalanga', label: 'Mpumalanga' },
  { value: 'Northern Cape', label: 'Northern Cape' },
  { value: 'North West', label: 'North West' },
  { value: 'Western Cape', label: 'Western Cape' },
];

export const MARITAL_STATUS_OPTIONS: PersonnelSelectOption[] = [
  { value: 'Single', label: 'Single' },
  { value: 'Married', label: 'Married' },
  { value: 'Divorced', label: 'Divorced' },
  { value: 'Widowed', label: 'Widowed' },
  { value: 'Life partner', label: 'Life partner' },
];

/** SA Employment Equity race categories (not language / tribal group). */
export const ETHNICITY_OPTIONS: PersonnelSelectOption[] = [
  { value: 'African', label: 'African' },
  { value: 'Coloured', label: 'Coloured' },
  { value: 'Indian', label: 'Indian' },
  { value: 'Asian', label: 'Asian' },
  { value: 'White', label: 'White' },
];

export const BLOOD_TYPE_OPTIONS: PersonnelSelectOption[] = [
  { value: 'A+', label: 'A+' },
  { value: 'A-', label: 'A-' },
  { value: 'B+', label: 'B+' },
  { value: 'B-', label: 'B-' },
  { value: 'AB+', label: 'AB+' },
  { value: 'AB-', label: 'AB-' },
  { value: 'O+', label: 'O+' },
  { value: 'O-', label: 'O-' },
];

export const SMOKER_OPTIONS: PersonnelSelectOption[] = [
  { value: 'No', label: 'No' },
  { value: 'Yes', label: 'Yes' },
  { value: 'Former', label: 'Former' },
];

export const YES_NO_OPTIONS: PersonnelSelectOption[] = [
  { value: 'Yes', label: 'Yes' },
  { value: 'No', label: 'No' },
];

export const CLOTHING_SIZE_OPTIONS: PersonnelSelectOption[] = [
  { value: 'XS', label: 'XS' },
  { value: 'S', label: 'S' },
  { value: 'M', label: 'M' },
  { value: 'L', label: 'L' },
  { value: 'XL', label: 'XL' },
  { value: 'XXL', label: 'XXL' },
  { value: 'XXXL', label: 'XXXL' },
];

export const NUMERIC_SIZE_OPTIONS: PersonnelSelectOption[] = [
  { value: '28', label: '28' },
  { value: '30', label: '30' },
  { value: '32', label: '32' },
  { value: '34', label: '34' },
  { value: '36', label: '36' },
  { value: '38', label: '38' },
  { value: '40', label: '40' },
  { value: '42', label: '42' },
  { value: '44', label: '44' },
  { value: '46', label: '46' },
  { value: '48', label: '48' },
  { value: '50', label: '50' },
  { value: '52', label: '52' },
  { value: '54', label: '54' },
  { value: '56', label: '56' },
];

export const DEPENDANT_COUNT_OPTIONS: PersonnelSelectOption[] = Array.from({ length: 13 }, (_, i) => ({
  value: String(i),
  label: String(i),
}));

export const EDUCATION_OPTIONS: PersonnelSelectOption[] = [
  { value: 'Primary School', label: 'Primary School' },
  { value: 'High School', label: 'High School' },
  { value: 'Technical University', label: 'Technical University' },
  { value: 'University', label: 'University' },
  { value: 'College', label: 'College' },
  { value: 'None', label: 'None' },
];

export const MEDICAL_AID_OPTIONS: PersonnelSelectOption[] = [
  { value: 'Discovery Health', label: 'Discovery Health' },
  { value: 'Bonitas', label: 'Bonitas' },
  { value: 'Momentum Health', label: 'Momentum Health' },
  { value: 'Medihelp', label: 'Medihelp' },
  { value: 'Fedhealth', label: 'Fedhealth' },
  { value: 'GEMS', label: 'GEMS' },
  { value: 'Bestmed', label: 'Bestmed' },
  { value: 'KeyHealth', label: 'KeyHealth' },
  { value: 'Medshield', label: 'Medshield' },
  { value: 'Profmed', label: 'Profmed' },
  { value: 'Sizwe Hosmed', label: 'Sizwe Hosmed' },
  { value: 'CompCare', label: 'CompCare' },
  { value: 'Other', label: 'Other' },
  { value: 'None', label: 'None' },
];

export const ALLERGY_OPTIONS: PersonnelSelectOption[] = [
  { value: 'None', label: 'None' },
  { value: 'Peanuts', label: 'Peanuts' },
  { value: 'Tree nuts', label: 'Tree nuts' },
  { value: 'Shellfish', label: 'Shellfish' },
  { value: 'Fish', label: 'Fish' },
  { value: 'Dairy', label: 'Dairy' },
  { value: 'Eggs', label: 'Eggs' },
  { value: 'Wheat / gluten', label: 'Wheat / gluten' },
  { value: 'Soy', label: 'Soy' },
  { value: 'Latex', label: 'Latex' },
  { value: 'Penicillin', label: 'Penicillin' },
  { value: 'Pollen', label: 'Pollen' },
  { value: 'Dust', label: 'Dust' },
  { value: 'Other', label: 'Other' },
];

export const BANK_ACCOUNT_TYPE_OPTIONS: PersonnelSelectOption[] = [
  { value: 'Cheque', label: 'Cheque' },
  { value: 'Savings', label: 'Savings' },
  { value: 'Transmission', label: 'Transmission' },
];

export const EMPLOYMENT_TYPE_OPTIONS: PersonnelSelectOption[] = [
  { value: 'full_time', label: 'Full time' },
  { value: 'part_time', label: 'Part time' },
  { value: 'contract', label: 'Contract' },
  { value: 'temporary', label: 'Temporary' },
];

export const personnelProfileSchemaShape = {
  height: optionalString,
  weight: optionalString,
  hairColor: optionalString,
  eyeColor: optionalString,
  gender: optionalString,
  ethnicity: optionalString,
  bodyType: optionalString,
  smokingHabits: optionalString,
  drinkingHabits: optionalString,
  dateOfBirth: optionalString,
  address: optionalString,
  city: optionalString,
  country: optionalString,
  zipCode: optionalString,
  aboutMe: optionalString,
  socialMedia: optionalString,
  maritalStatus: optionalString,
  numberDependents: optionalNumber,
  currentAge: optionalNumber,
  shoeSize: optionalString,
  shirtSize: optionalString,
  pantsSize: optionalString,
  dressSize: optionalString,
  coatSize: optionalString,
  nationalId: optionalString,
  passportNo: optionalString,
  visaExpiryDate: optionalString,
  fingerIndex: optionalString,
  religion: optionalString,
  overallSize: optionalString,
  complex: optionalString,
  suburb: optionalString,
  province: optionalString,
  ownTransport: optionalString,
  education: optionalString,
  homeLanguage: optionalString,
  secondLanguage: optionalString,
  bloodType: optionalString,
  chronicDisease: optionalString,
  allergies: optionalString,
  vaccinationStatus: optionalString,
  vaccineBrand: optionalString,
  medicalAidName: optionalString,
  medicalAidMembershipNo: optionalString,
  medicalAidType: optionalString,
  taxNumber: optionalString,
  taxOffice: optionalString,
  bankName: optionalString,
  bankAccountNo: optionalString,
  bankBranchCode: optionalString,
  bankAccountType: optionalString,
  lifeInsurance: optionalString,
  personalCarInsurance: optionalString,
  householdInsurance: optionalString,
  funeralPlan: optionalString,
  partnerName: optionalString,
  partnerIdNo: optionalString,
  partnerContactNo: optionalString,
  nextOfKinName: optionalString,
  nextOfKinIdNo: optionalString,
  nextOfKinContactNo: optionalString,
  emergencyContactNo: optionalString,
  mainDependantName: optionalString,
  dependantId: optionalString,
  dependantContactNo: optionalString,
};

export const personnelEmploymentSchemaShape = {
  branchref: optionalString,
  position: optionalString,
  department: optionalString,
  startDate: optionalString,
  endDate: optionalString,
  isCurrentlyEmployed: optionalBoolean,
  email: optionalString,
  contactNumber: optionalString,
  divisionName: optionalString,
  employmentType: optionalString,
  directManager: optionalString,
  directSupervisor: optionalString,
  directTeamLeader: optionalString,
  directDirector: optionalString,
  leaveDays: optionalNumber,
  leaveRate: optionalString,
  medicalLeaveDays: optionalNumber,
  wageType: optionalString,
  wageDay: optionalString,
  salaryDay: optionalString,
  ratePerHour: optionalNumber,
  employeeNumber: optionalString,
};

export const staffProfileSchema = z.object(personnelProfileSchemaShape);
export const staffEmploymentSchema = z.object(personnelEmploymentSchemaShape);

export type StaffProfileFormValues = z.infer<typeof staffProfileSchema>;
export type StaffEmploymentFormValues = z.infer<typeof staffEmploymentSchema>;

export function getEmptyPersonnelProfile(): StaffProfileFormValues {
  return {
    height: null,
    weight: null,
    hairColor: null,
    eyeColor: null,
    gender: null,
    ethnicity: null,
    bodyType: null,
    smokingHabits: null,
    drinkingHabits: null,
    dateOfBirth: null,
    address: null,
    city: null,
    country: null,
    zipCode: null,
    aboutMe: null,
    socialMedia: null,
    maritalStatus: null,
    numberDependents: null,
    currentAge: null,
    shoeSize: null,
    shirtSize: null,
    pantsSize: null,
    dressSize: null,
    coatSize: null,
    nationalId: null,
    passportNo: null,
    visaExpiryDate: null,
    fingerIndex: null,
    religion: null,
    overallSize: null,
    complex: null,
    suburb: null,
    province: null,
    ownTransport: null,
    education: null,
    homeLanguage: null,
    secondLanguage: null,
    bloodType: null,
    chronicDisease: null,
    allergies: null,
    vaccinationStatus: null,
    vaccineBrand: null,
    medicalAidName: null,
    medicalAidMembershipNo: null,
    medicalAidType: null,
    taxNumber: null,
    taxOffice: null,
    bankName: null,
    bankAccountNo: null,
    bankBranchCode: null,
    bankAccountType: null,
    lifeInsurance: null,
    personalCarInsurance: null,
    householdInsurance: null,
    funeralPlan: null,
    partnerName: null,
    partnerIdNo: null,
    partnerContactNo: null,
    nextOfKinName: null,
    nextOfKinIdNo: null,
    nextOfKinContactNo: null,
    emergencyContactNo: null,
    mainDependantName: null,
    dependantId: null,
    dependantContactNo: null,
  };
}

export function getEmptyEmploymentProfile(): StaffEmploymentFormValues {
  return {
    branchref: null,
    position: null,
    department: null,
    startDate: null,
    endDate: null,
    isCurrentlyEmployed: true,
    email: null,
    contactNumber: null,
    divisionName: null,
    employmentType: null,
    directManager: null,
    directSupervisor: null,
    directTeamLeader: null,
    directDirector: null,
    leaveDays: null,
    leaveRate: null,
    medicalLeaveDays: null,
    wageType: null,
    wageDay: null,
    salaryDay: null,
    ratePerHour: null,
    employeeNumber: null,
  };
}

function str(value: unknown): string | null {
  if (value == null) return null;
  const text = String(value).trim();
  return text.length ? text : null;
}

function num(value: unknown): number | null {
  if (value == null || value === '') return null;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function bool(value: unknown): boolean | null {
  if (value == null) return null;
  return Boolean(value);
}

/** Keep a saved select value, using the option's canonical spelling when it matches. */
export function canonicalSelectValue(
  value: string | null,
  options: readonly PersonnelSelectOption[],
): string | null {
  if (!value) return null;
  const found = options.find((option) => option.value.toLowerCase() === value.toLowerCase());
  return found?.value ?? value;
}

export function mapProfileFromApi(
  profile: Record<string, unknown> | null | undefined,
  parseDate: (value: unknown) => string | null,
): StaffProfileFormValues {
  const empty = getEmptyPersonnelProfile();
  if (!profile) return empty;
  return {
    ...empty,
    height: str(profile.height),
    weight: str(profile.weight),
    hairColor: str(profile.hairColor),
    eyeColor: str(profile.eyeColor),
    gender: canonicalSelectValue(str(profile.gender), GENDER_OPTIONS),
    ethnicity: canonicalSelectValue(str(profile.ethnicity), ETHNICITY_OPTIONS),
    bodyType: str(profile.bodyType),
    smokingHabits: canonicalSelectValue(str(profile.smokingHabits), SMOKER_OPTIONS),
    drinkingHabits: str(profile.drinkingHabits),
    dateOfBirth: parseDate(profile.dateOfBirth),
    address: str(profile.address),
    city: str(profile.city),
    country: canonicalSelectValue(str(profile.country), COUNTRY_OPTIONS),
    zipCode: str(profile.zipCode),
    aboutMe: str(profile.aboutMe),
    socialMedia: str(profile.socialMedia),
    maritalStatus: canonicalSelectValue(str(profile.maritalStatus), MARITAL_STATUS_OPTIONS),
    numberDependents: num(profile.numberDependents),
    currentAge: num(profile.currentAge),
    shoeSize: str(profile.shoeSize),
    shirtSize: canonicalSelectValue(str(profile.shirtSize), CLOTHING_SIZE_OPTIONS),
    pantsSize: canonicalSelectValue(str(profile.pantsSize), NUMERIC_SIZE_OPTIONS),
    dressSize: str(profile.dressSize),
    coatSize: str(profile.coatSize),
    nationalId: str(profile.nationalId),
    passportNo: str(profile.passportNo),
    visaExpiryDate: parseDate(profile.visaExpiryDate),
    fingerIndex: str(profile.fingerIndex),
    religion: str(profile.religion),
    overallSize: canonicalSelectValue(str(profile.overallSize), NUMERIC_SIZE_OPTIONS),
    complex: str(profile.complex),
    suburb: str(profile.suburb),
    province: canonicalSelectValue(str(profile.province), SA_PROVINCE_OPTIONS),
    ownTransport: canonicalSelectValue(str(profile.ownTransport), YES_NO_OPTIONS),
    education: canonicalSelectValue(str(profile.education), EDUCATION_OPTIONS),
    homeLanguage: str(profile.homeLanguage),
    secondLanguage: str(profile.secondLanguage),
    bloodType: canonicalSelectValue(str(profile.bloodType), BLOOD_TYPE_OPTIONS),
    chronicDisease: canonicalSelectValue(str(profile.chronicDisease), YES_NO_OPTIONS),
    allergies: canonicalSelectValue(str(profile.allergies), ALLERGY_OPTIONS),
    vaccinationStatus: str(profile.vaccinationStatus),
    vaccineBrand: str(profile.vaccineBrand),
    medicalAidName: canonicalSelectValue(str(profile.medicalAidName), MEDICAL_AID_OPTIONS),
    medicalAidMembershipNo: str(profile.medicalAidMembershipNo),
    medicalAidType: str(profile.medicalAidType),
    taxNumber: str(profile.taxNumber),
    taxOffice: str(profile.taxOffice),
    bankName: str(profile.bankName),
    bankAccountNo: str(profile.bankAccountNo),
    bankBranchCode: str(profile.bankBranchCode),
    bankAccountType: canonicalSelectValue(str(profile.bankAccountType), BANK_ACCOUNT_TYPE_OPTIONS),
    lifeInsurance: str(profile.lifeInsurance),
    personalCarInsurance: str(profile.personalCarInsurance),
    householdInsurance: str(profile.householdInsurance),
    funeralPlan: str(profile.funeralPlan),
    partnerName: str(profile.partnerName),
    partnerIdNo: str(profile.partnerIdNo),
    partnerContactNo: str(profile.partnerContactNo),
    nextOfKinName: str(profile.nextOfKinName),
    nextOfKinIdNo: str(profile.nextOfKinIdNo),
    nextOfKinContactNo: str(profile.nextOfKinContactNo),
    emergencyContactNo: str(profile.emergencyContactNo),
    mainDependantName: str(profile.mainDependantName),
    dependantId: str(profile.dependantId),
    dependantContactNo: str(profile.dependantContactNo),
  };
}

export function mapEmploymentFromApi(
  emp: Record<string, unknown> | null | undefined,
  parseDate: (value: unknown) => string | null,
): StaffEmploymentFormValues {
  const empty = getEmptyEmploymentProfile();
  if (!emp) return empty;
  return {
    ...empty,
    branchref: str(emp.branchref),
    position: str(emp.position),
    department: str(emp.department),
    startDate: parseDate(emp.startDate),
    endDate: parseDate(emp.endDate),
    isCurrentlyEmployed: bool(emp.isCurrentlyEmployed) ?? true,
    email: str(emp.email),
    contactNumber: str(emp.contactNumber),
    divisionName: str(emp.divisionName),
    employmentType: canonicalSelectValue(str(emp.employmentType), EMPLOYMENT_TYPE_OPTIONS),
    directManager: str(emp.directManager),
    directSupervisor: str(emp.directSupervisor),
    directTeamLeader: str(emp.directTeamLeader),
    directDirector: str(emp.directDirector),
    leaveDays: num(emp.leaveDays),
    leaveRate: str(emp.leaveRate),
    medicalLeaveDays: num(emp.medicalLeaveDays),
    wageType: str(emp.wageType),
    wageDay: str(emp.wageDay),
    salaryDay: str(emp.salaryDay),
    ratePerHour: num(emp.ratePerHour),
    employeeNumber: str(emp.employeeNumber),
  };
}

export const PERSONNEL_IDENTITY_FIELDS: PersonnelFieldSpec[] = [
  { name: 'nationalId', label: 'ID No', kind: 'text', placeholder: FORM_PLACEHOLDERS.nationalId },
  { name: 'passportNo', label: 'Passport No', kind: 'text', placeholder: 'e.g. A12345678' },
  { name: 'visaExpiryDate', label: 'Visa expiry date', kind: 'date' },
  { name: 'fingerIndex', label: 'Finger index', kind: 'text', placeholder: 'e.g. Right index' },
  { name: 'religion', label: 'Religion', kind: 'text', placeholder: 'e.g. Christian' },
  { name: 'ethnicity', label: 'Ethnicity', kind: 'select', options: ETHNICITY_OPTIONS },
  { name: 'maritalStatus', label: 'Marital status', kind: 'select', options: MARITAL_STATUS_OPTIONS },
];

export const PERSONNEL_SIZE_FIELDS: PersonnelFieldSpec[] = [
  { name: 'height', label: 'Height', kind: 'text', placeholder: 'e.g. 175 cm' },
  { name: 'weight', label: 'Weight', kind: 'text', placeholder: 'e.g. 70 kg' },
  { name: 'shirtSize', label: 'Top size', kind: 'select', options: CLOTHING_SIZE_OPTIONS },
  { name: 'shoeSize', label: 'Shoe size', kind: 'text', placeholder: 'e.g. UK 8' },
  { name: 'overallSize', label: 'Overall size', kind: 'select', options: NUMERIC_SIZE_OPTIONS },
  { name: 'pantsSize', label: 'Pants size', kind: 'select', options: NUMERIC_SIZE_OPTIONS },
];

export const PERSONNEL_EDUCATION_FIELDS: PersonnelFieldSpec[] = [
  { name: 'education', label: 'Education', kind: 'select', options: EDUCATION_OPTIONS },
  { name: 'homeLanguage', label: 'Home language', kind: 'text', placeholder: 'e.g. isiXhosa' },
  { name: 'secondLanguage', label: 'Second language', kind: 'text', placeholder: 'e.g. English' },
];

export const PERSONNEL_ADDRESS_FIELDS: PersonnelFieldSpec[] = [
  { name: 'complex', label: 'Complex / plot', kind: 'text', placeholder: 'e.g. Sunrise Estate' },
  { name: 'address', label: 'Street address', kind: 'text', placeholder: FORM_PLACEHOLDERS.street },
  { name: 'suburb', label: 'Suburb / town', kind: 'text', placeholder: FORM_PLACEHOLDERS.suburb },
  { name: 'city', label: 'City', kind: 'text', placeholder: FORM_PLACEHOLDERS.city },
  { name: 'province', label: 'Province / state', kind: 'select', options: SA_PROVINCE_OPTIONS },
  { name: 'zipCode', label: 'Postal code', kind: 'text', placeholder: FORM_PLACEHOLDERS.postalCode },
  { name: 'country', label: 'Country', kind: 'select', options: COUNTRY_OPTIONS },
  { name: 'ownTransport', label: 'Own transport', kind: 'select', options: YES_NO_OPTIONS },
];

export const PERSONNEL_ADDRESS_OPTIONAL_FIELDS: PersonnelFieldSpec[] = PERSONNEL_ADDRESS_FIELDS.filter(
  (field) => field.name !== 'address' && field.name !== 'city' && field.name !== 'country',
);

export const PERSONNEL_HEALTH_FIELDS: PersonnelFieldSpec[] = [
  { name: 'smokingHabits', label: 'Smoker', kind: 'select', options: SMOKER_OPTIONS },
  { name: 'bloodType', label: 'Blood type', kind: 'select', options: BLOOD_TYPE_OPTIONS },
  { name: 'chronicDisease', label: 'Chronic disease', kind: 'select', options: YES_NO_OPTIONS },
  { name: 'allergies', label: 'Allergies', kind: 'select', options: ALLERGY_OPTIONS },
  { name: 'medicalAidName', label: 'Medical aid', kind: 'select', options: MEDICAL_AID_OPTIONS },
  { name: 'medicalAidMembershipNo', label: 'Membership No', kind: 'text', placeholder: 'e.g. 123456789' },
  { name: 'medicalAidType', label: 'Aid type', kind: 'text', placeholder: 'e.g. Comprehensive' },
  { name: 'vaccinationStatus', label: 'Vaccination status', kind: 'text', placeholder: 'e.g. Fully vaccinated' },
  { name: 'vaccineBrand', label: 'Vaccine brand', kind: 'text', placeholder: 'e.g. Pfizer' },
];

export const PERSONNEL_EMERGENCY_FIELDS: PersonnelFieldSpec[] = [
  { name: 'partnerName', label: 'Partner name', kind: 'text', placeholder: FORM_PLACEHOLDERS.fullName },
  { name: 'partnerIdNo', label: 'Partner ID No', kind: 'text', placeholder: FORM_PLACEHOLDERS.idOrPassport },
  { name: 'partnerContactNo', label: 'Partner contact No', kind: 'tel', placeholder: FORM_PLACEHOLDERS.phone },
  { name: 'nextOfKinName', label: 'Next of kin', kind: 'text', placeholder: 'e.g. John Smith' },
  { name: 'nextOfKinIdNo', label: 'Next of kin ID No', kind: 'text', placeholder: FORM_PLACEHOLDERS.idOrPassport },
  { name: 'nextOfKinContactNo', label: 'Next of kin contact No', kind: 'tel', placeholder: FORM_PLACEHOLDERS.phone },
  { name: 'emergencyContactNo', label: 'Emergency contact No', kind: 'tel', placeholder: FORM_PLACEHOLDERS.phone },
];

export const PERSONNEL_DEPENDANT_FIELDS: PersonnelFieldSpec[] = [
  { name: 'mainDependantName', label: 'Main dependant name', kind: 'text', placeholder: 'e.g. Child Smith' },
  { name: 'dependantId', label: 'Dependant ID', kind: 'text', placeholder: FORM_PLACEHOLDERS.idOrPassport },
  { name: 'dependantContactNo', label: 'Dependant contact No', kind: 'tel', placeholder: FORM_PLACEHOLDERS.phone },
  {
    name: 'numberDependents',
    label: 'No of dependants',
    kind: 'select',
    options: DEPENDANT_COUNT_OPTIONS,
    valueAsNumber: true,
  },
];

export const PERSONNEL_BANKING_FIELDS: PersonnelFieldSpec[] = [
  { name: 'bankName', label: 'Bank name', kind: 'text', placeholder: 'e.g. FNB' },
  { name: 'bankAccountNo', label: 'Account No', kind: 'text', placeholder: '7–11 digits' },
  { name: 'bankBranchCode', label: 'Branch code', kind: 'text', placeholder: '6 digits' },
  { name: 'bankAccountType', label: 'Account type', kind: 'select', options: BANK_ACCOUNT_TYPE_OPTIONS },
];

export const PERSONNEL_TAX_FIELDS: PersonnelFieldSpec[] = [
  { name: 'taxNumber', label: 'Tax number', kind: 'text', placeholder: '10-digit tax number' },
  { name: 'taxOffice', label: 'Tax office', kind: 'text', placeholder: 'e.g. SARS Cape Town' },
];

export const PERSONNEL_INSURANCE_FIELDS: PersonnelFieldSpec[] = [
  { name: 'lifeInsurance', label: 'Life insurance', kind: 'text', placeholder: 'e.g. Old Mutual' },
  { name: 'personalCarInsurance', label: 'Car insurance', kind: 'text', placeholder: 'e.g. Outsurance' },
  { name: 'householdInsurance', label: 'Household insurance', kind: 'text', placeholder: 'e.g. Santam' },
  { name: 'funeralPlan', label: 'Funeral plan', kind: 'text', placeholder: 'e.g. AVBOB' },
];

export const JOB_INFORMATION_FIELDS: PersonnelFieldSpec[] = [
  { name: 'employeeNumber', label: 'Employee No', kind: 'text', placeholder: 'e.g. EMP001' },
  { name: 'divisionName', label: 'Division name', kind: 'text', placeholder: 'e.g. Retail Division' },
  { name: 'employmentType', label: 'Employment type', kind: 'select', options: EMPLOYMENT_TYPE_OPTIONS },
  { name: 'directManager', label: 'Direct manager', kind: 'text', placeholder: FORM_PLACEHOLDERS.fullName },
  { name: 'directSupervisor', label: 'Direct supervisor', kind: 'text', placeholder: 'e.g. John Doe' },
  { name: 'directTeamLeader', label: 'Direct team leader', kind: 'text', placeholder: 'e.g. Sarah Jones' },
  { name: 'directDirector', label: 'Direct director', kind: 'text', placeholder: 'e.g. Michael Brown' },
  { name: 'leaveDays', label: 'Leave days', kind: 'number', placeholder: 'e.g. 15' },
  { name: 'leaveRate', label: 'Leave rate', kind: 'text', placeholder: 'e.g. 1.0 per month' },
  { name: 'medicalLeaveDays', label: 'Medical leave days', kind: 'number', placeholder: 'e.g. 3' },
  { name: 'wageType', label: 'Wage type', kind: 'text', placeholder: 'e.g. Monthly' },
  { name: 'wageDay', label: 'Wage day', kind: 'text', placeholder: 'e.g. Last Friday' },
  { name: 'salaryDay', label: 'Salary day', kind: 'text', placeholder: 'e.g. 25' },
  { name: 'ratePerHour', label: 'Rate per hour (ZAR)', kind: 'number', placeholder: 'e.g. 85.50' },
];

export const PERSONNEL_DETAILS_GROUPS: { title: string; fields: PersonnelFieldSpec[] }[] = [
  {
    title: 'Identity',
    fields: [
      { name: 'gender', label: 'Gender', kind: 'select', options: GENDER_OPTIONS },
      { name: 'dateOfBirth', label: 'Date of birth', kind: 'date', datePreset: 'birthdate' },
      ...PERSONNEL_IDENTITY_FIELDS,
    ],
  },
  { title: 'Sizes', fields: PERSONNEL_SIZE_FIELDS },
  { title: 'Education and languages', fields: PERSONNEL_EDUCATION_FIELDS },
  { title: 'Address', fields: PERSONNEL_ADDRESS_FIELDS },
  { title: 'Medical', fields: PERSONNEL_HEALTH_FIELDS },
  { title: 'Emergency contacts', fields: PERSONNEL_EMERGENCY_FIELDS },
  { title: 'Dependants', fields: PERSONNEL_DEPENDANT_FIELDS },
  { title: 'Banking', fields: PERSONNEL_BANKING_FIELDS },
  { title: 'Tax', fields: PERSONNEL_TAX_FIELDS },
  { title: 'Insurance', fields: PERSONNEL_INSURANCE_FIELDS },
];

/**
 * Saved profile columns that the intake form does not ask for. Shown on the staff
 * settings page and the print summary so every stored value is visible and editable.
 */
export const PERSONNEL_ADDITIONAL_FIELDS: PersonnelFieldSpec[] = [
  { name: 'hairColor', label: 'Hair colour', kind: 'text' },
  { name: 'eyeColor', label: 'Eye colour', kind: 'text' },
  { name: 'bodyType', label: 'Body type', kind: 'text' },
  { name: 'drinkingHabits', label: 'Drinking habits', kind: 'text' },
  { name: 'dressSize', label: 'Dress size', kind: 'text' },
  { name: 'coatSize', label: 'Coat size', kind: 'text' },
  { name: 'socialMedia', label: 'Social media', kind: 'text' },
  { name: 'aboutMe', label: 'About', kind: 'text' },
];

export const PERSONNEL_ADDITIONAL_GROUP: { title: string; fields: PersonnelFieldSpec[] } = {
  title: 'Additional details',
  fields: PERSONNEL_ADDITIONAL_FIELDS,
};
