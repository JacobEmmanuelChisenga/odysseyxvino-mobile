import { ApiError } from '@/services/api/types';

export type AuthFieldErrors = Partial<
  Record<'name' | 'phone' | 'pin' | 'otp' | 'date_of_birth', string>
>;

const PHONE_DIGITS = /^\d{9,15}$/;
const PIN_DIGITS = /^\d{4,6}$/;

export function digitsOnly(value: string): string {
  return value.replace(/\D+/g, '');
}

export function yearsAgo(years: number): Date {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setFullYear(date.getFullYear() - years);
  return date;
}

export function isAtLeastAge(ymd: string, age = 18): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return false;
  const [year, month, day] = ymd.split('-').map(Number);
  const dob = new Date(year, month - 1, day, 12, 0, 0, 0);
  return dob <= yearsAgo(age);
}

export function validateLogin(phone: string, pin: string): AuthFieldErrors {
  const errors: AuthFieldErrors = {};
  if (!digitsOnly(phone)) errors.phone = 'Enter your phone number.';
  else if (!PHONE_DIGITS.test(digitsOnly(phone))) errors.phone = 'Enter a valid phone number.';
  if (!pin) errors.pin = 'Enter your PIN.';
  else if (!PIN_DIGITS.test(pin)) errors.pin = 'PIN must be 4 to 6 digits.';
  return errors;
}

export function validateRegister(input: {
  name: string;
  phone: string;
  pin: string;
  dateOfBirth: string;
  otp?: string;
  otpRequired?: boolean;
}): AuthFieldErrors {
  const errors: AuthFieldErrors = {};
  if (!input.name.trim()) errors.name = 'Enter your full name.';
  if (!digitsOnly(input.phone)) errors.phone = 'Enter your phone number.';
  else if (!PHONE_DIGITS.test(digitsOnly(input.phone))) errors.phone = 'Enter a valid phone number.';
  if (!input.dateOfBirth) errors.date_of_birth = 'Select your date of birth.';
  else if (!isAtLeastAge(input.dateOfBirth, 18)) {
    errors.date_of_birth = 'You must be at least 18 years old to register.';
  }
  if (!input.pin) errors.pin = 'Create a 4 to 6 digit PIN.';
  else if (!PIN_DIGITS.test(input.pin)) errors.pin = 'PIN must be 4 to 6 digits.';
  if (input.otpRequired && !input.otp?.trim()) errors.otp = 'Enter the verification code.';
  return errors;
}

export function authFieldErrors(error: unknown): AuthFieldErrors {
  if (!(error instanceof ApiError) || !error.body.errors) return {};
  const mapped: AuthFieldErrors = {};
  const keys: Array<keyof AuthFieldErrors> = ['name', 'phone', 'pin', 'otp', 'date_of_birth'];
  for (const key of keys) {
    const message = error.body.errors[key]?.[0];
    if (message) mapped[key] = message;
  }
  return mapped;
}

export function authErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    if (error.status === 0) return error.firstError();
    if (error.status === 423) {
      return error.message || 'This account is locked. Try again later.';
    }
    if (error.status >= 500) {
      return 'The server had a problem. Please try again in a moment.';
    }
    return error.firstError() || fallback;
  }
  return 'Cannot reach the server. Check your connection and try again.';
}
