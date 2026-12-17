import { describe, expect, it } from 'vitest';
import {
  employeeIntakeProfileUpdateSchema,
  employeeIntakeSchema,
  getDefaultEmployeeIntakeValues,
} from './employee-intake-schema';
import { saIdChecksumDigit } from './sa-field-rules';

const VALID_SA_ID = `900115580008${saIdChecksumDigit('900115580008')}`;

function completeProfile(overrides: Record<string, unknown> = {}) {
  const defaults = getDefaultEmployeeIntakeValues().profile;
  return {
    ...defaults,
    gender: 'female' as const,
    dateOfBirth: '1990-01-15',
    address: '1 Main Street',
    city: 'Cape Town',
    country: 'South Africa',
    nationalId: VALID_SA_ID,
    ethnicity: 'African',
    education: 'High School',
    homeLanguage: 'isiXhosa',
    secondLanguage: 'English',
    partnerName: 'Jane Smith',
    partnerIdNo: 'A12345678',
    partnerContactNo: '+27641234567',
    nextOfKinName: 'John Smith',
    nextOfKinIdNo: 'B12345678',
    nextOfKinContactNo: '+27641234567',
    emergencyContactNo: '+27641234567',
    bankName: 'FNB',
    bankAccountNo: '6319848837',
    bankBranchCode: '250655',
    bankAccountType: 'Cheque',
    ...overrides,
  };
}

function validIntake(overrides: Record<string, unknown> = {}) {
  const defaults = getDefaultEmployeeIntakeValues('jane@example.com');
  return {
    ...defaults,
    name: 'Jane',
    surname: 'Smith',
    email: 'jane@example.com',
    phone: '+27641234567',
    password: 'SecurePass1',
    confirmPassword: 'SecurePass1',
    consentToProcess: true,
    profile: completeProfile(),
    employmentProfile: {
      ...defaults.employmentProfile,
      contactNumber: '+27641234567',
    },
    ...overrides,
  };
}

describe('employeeIntakeSchema', () => {
  it('accepts a complete valid profile', () => {
    const result = employeeIntakeSchema.safeParse(validIntake());
    expect(result.success).toBe(true);
  });

  it('rejects a password without upper, lower, and digit', () => {
    const result = employeeIntakeSchema.safeParse(
      validIntake({ password: 'password', confirmPassword: 'password' }),
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path.includes('password'))).toBe(true);
    }
  });

  it('rejects a password shorter than 8 characters', () => {
    const result = employeeIntakeSchema.safeParse(
      validIntake({ password: 'Ab1', confirmPassword: 'Ab1' }),
    );
    expect(result.success).toBe(false);
  });

  it('rejects mismatched passwords', () => {
    const result = employeeIntakeSchema.safeParse(
      validIntake({ password: 'SecurePass1', confirmPassword: 'SecurePass2' }),
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path.includes('confirmPassword'))).toBe(
        true,
      );
    }
  });

  it('requires an explicit gender choice', () => {
    const defaults = getDefaultEmployeeIntakeValues();
    expect(defaults.profile.gender).toBeUndefined();
    const result = employeeIntakeSchema.safeParse(
      validIntake({
        profile: {
          ...defaults.profile,
          gender: undefined,
          dateOfBirth: '1990-01-15',
          address: '1 Main Street',
          city: 'Cape Town',
          country: 'South Africa',
        },
      }),
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path.includes('gender'))).toBe(true);
    }
  });

  it('rejects a date of birth outside ages 16–80', () => {
    const defaults = getDefaultEmployeeIntakeValues();
    const tooYoung = employeeIntakeSchema.safeParse(
      validIntake({
        profile: {
          ...defaults.profile,
          gender: 'male',
          dateOfBirth: new Date().toISOString().slice(0, 10),
          address: '1 Main Street',
          city: 'Cape Town',
          country: 'South Africa',
        },
      }),
    );
    expect(tooYoung.success).toBe(false);

    const tooOld = employeeIntakeSchema.safeParse(
      validIntake({
        profile: {
          ...defaults.profile,
          gender: 'male',
          dateOfBirth: '1920-01-01',
          address: '1 Main Street',
          city: 'Cape Town',
          country: 'South Africa',
        },
      }),
    );
    expect(tooOld.success).toBe(false);
  });

  it('accepts a profile that leaves sizes, medical, dependants, tax, and insurance blank', () => {
    const result = employeeIntakeSchema.safeParse(validIntake());
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.profile.nationalId).toBe(VALID_SA_ID);
      expect(result.data.profile.shirtSize).toBeFalsy();
      expect(result.data.profile.taxNumber).toBeFalsy();
      expect(result.data.profile.visaExpiryDate).toBeFalsy();
    }
  });

  it('rejects a profile missing ethnicity, education, and languages', () => {
    const result = employeeIntakeSchema.safeParse(
      validIntake({
        profile: completeProfile({
          ethnicity: '',
          education: null,
          homeLanguage: ' ',
          secondLanguage: '',
        }),
      }),
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path.includes('ethnicity'))).toBe(true);
      expect(result.error.issues.some((issue) => issue.path.includes('education'))).toBe(true);
      expect(result.error.issues.some((issue) => issue.path.includes('homeLanguage'))).toBe(true);
      expect(result.error.issues.some((issue) => issue.path.includes('secondLanguage'))).toBe(
        true,
      );
    }
  });

  it('rejects a profile missing emergency contacts and banking', () => {
    const result = employeeIntakeSchema.safeParse(
      validIntake({
        profile: completeProfile({
          partnerName: '',
          bankName: null,
          bankAccountType: 'Not specified',
        }),
      }),
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path.includes('partnerName'))).toBe(true);
      expect(result.error.issues.some((issue) => issue.path.includes('bankName'))).toBe(true);
      expect(result.error.issues.some((issue) => issue.path.includes('bankAccountType'))).toBe(
        true,
      );
    }
  });

  it('rejects an invalid South African ID when country is South Africa', () => {
    const defaults = getDefaultEmployeeIntakeValues();
    const result = employeeIntakeSchema.safeParse(
      validIntake({
        profile: {
          ...defaults.profile,
          gender: 'female',
          dateOfBirth: '1990-01-15',
          address: '1 Main Street',
          city: 'Cape Town',
          country: 'South Africa',
          nationalId: '328219412',
        },
      }),
    );
    expect(result.success).toBe(false);
  });

  it('accepts a generic national ID for non-SA countries', () => {
    const result = employeeIntakeSchema.safeParse(
      validIntake({
        profile: completeProfile({
          address: '1 Main Street',
          city: 'Harare',
          country: 'Zimbabwe',
          nationalId: '63-123456-A-78',
        }),
      }),
    );
    expect(result.success).toBe(true);
  });

  it('rejects a profile with neither an ID nor a passport', () => {
    const defaults = getDefaultEmployeeIntakeValues();
    const result = employeeIntakeSchema.safeParse(
      validIntake({
        profile: {
          ...defaults.profile,
          gender: 'female',
          dateOfBirth: '1990-01-15',
          address: '1 Main Street',
          city: 'Cape Town',
          country: 'South Africa',
          nationalId: '   ',
          passportNo: '',
        },
      }),
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path.includes('nationalId'))).toBe(true);
    }
  });

  it('accepts a profile update without a password when an ID is present', () => {
    const { password: _password, confirmPassword: _confirm, ...rest } = validIntake();
    const result = employeeIntakeProfileUpdateSchema.safeParse({
      ...rest,
      password: '',
      confirmPassword: '',
    });
    expect(result.success).toBe(true);
  });

  it('accepts a passport number instead of a national ID when the visa expiry is set', () => {
    const result = employeeIntakeSchema.safeParse(
      validIntake({
        profile: completeProfile({
          gender: 'male',
          dateOfBirth: '1985-06-20',
          address: '10 High Street',
          city: 'London',
          country: 'United Kingdom',
          nationalId: '',
          passportNo: 'BN2203945',
          visaExpiryDate: '2027-11-13',
        }),
      }),
    );
    expect(result.success).toBe(true);
  });

  it('rejects a passport number without a visa expiry date', () => {
    const result = employeeIntakeSchema.safeParse(
      validIntake({
        profile: completeProfile({
          nationalId: '',
          passportNo: 'BN2203945',
          visaExpiryDate: '',
        }),
      }),
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path.includes('visaExpiryDate'))).toBe(
        true,
      );
    }
  });

  it('accepts local-format phone numbers without a country code', () => {
    const result = employeeIntakeSchema.safeParse(
      validIntake({
        phone: '07123 456789',
        employmentProfile: {
          ...getDefaultEmployeeIntakeValues().employmentProfile,
          contactNumber: '07123 456789',
        },
      }),
    );
    expect(result.success).toBe(true);
  });

  it('rejects a short or non-numeric phone', () => {
    const short = employeeIntakeSchema.safeParse(validIntake({ phone: '123' }));
    expect(short.success).toBe(false);
    const letters = employeeIntakeSchema.safeParse(validIntake({ phone: 'not-a-phone' }));
    expect(letters.success).toBe(false);
  });

  it('defaults country to South Africa', () => {
    expect(getDefaultEmployeeIntakeValues().profile.country).toBe('South Africa');
  });
});
