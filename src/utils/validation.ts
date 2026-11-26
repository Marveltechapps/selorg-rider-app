/** Client-side checks aligned with picker auth schemas (4-digit OTP, email). */

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function digitsOnly(value: string, max = 10): string {
  return value.replace(/\D/g, '').slice(0, max);
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function isValidEmail(value: string): boolean {
  return EMAIL_RE.test(normalizeEmail(value));
}

export function isValidIndianMobile(value: string): boolean {
  return /^\d{10}$/.test(digitsOnly(value));
}

export function isValidOtp(value: string, length = 4): boolean {
  return new RegExp(`^\\d{${length}}$`).test(value.trim());
}

/**
 * Indian plates after spaces and hyphens are removed.
 * Standard RTO: `KA01AB1234`. Bharat series: `22BH1234AA`.
 */
const STANDARD_PLATE_RE = /^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{1,4}$/;
const BHARAT_PLATE_RE = /^[0-9]{2}BH[0-9]{4}[A-Z]{1,2}$/;

export function normalizeVehicleRegistration(value: string): string {
  return value.toUpperCase().replace(/[\s-]/g, '');
}

/** Keep only characters a plate can contain, capped for the onboarding field. */
export function sanitizeVehicleRegistration(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9 -]/g, '').slice(0, 16);
}

export function isValidVehicleRegistration(value: string): boolean {
  const plate = normalizeVehicleRegistration(value);
  return STANDARD_PLATE_RE.test(plate) || BHARAT_PLATE_RE.test(plate);
}

export function vehicleRegistrationError(value: string): string | null {
  const raw = value.trim();
  if (!raw) {
    return 'Enter the vehicle registration number.';
  }
  if (!isValidVehicleRegistration(raw)) {
    return 'Enter a valid registration number, e.g. KA 01 AB 1234.';
  }
  return null;
}

/** Indian bank account: 9–18 digits (matches picker bank schema). */
export const BANK_ACCOUNT_RE = /^\d{9,18}$/;

/** IFSC: 4 letters + 0 + 6 alphanumeric (matches picker bank schema). */
export const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;

export function normalizeIfsc(value: string): string {
  return value.replace(/\s+/g, '').toUpperCase().slice(0, 11);
}

export function sanitizeBankAccount(value: string): string {
  return value.replace(/\D/g, '').slice(0, 18);
}

export function isValidBankAccount(value: string): boolean {
  return BANK_ACCOUNT_RE.test(value.trim());
}

export function isValidIfsc(value: string): boolean {
  return IFSC_RE.test(normalizeIfsc(value));
}

export function maskBankAccount(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (digits.length < 4) {
    return '****';
  }
  return `${'*'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}

/** Returns a user-facing error, or null when the bank form is complete and valid. */
export function bankDetailsError(input: {
  accountHolderName: string;
  accountNumber: string;
  confirmAccountNumber: string;
  ifscCode: string;
  bankName?: string;
  requireBankName?: boolean;
}): string | null {
  const holder = input.accountHolderName.trim();
  const account = input.accountNumber.trim();
  const confirm = input.confirmAccountNumber.trim();
  const ifsc = normalizeIfsc(input.ifscCode);
  const bankName = (input.bankName || '').trim();

  if (holder.length < 2) {
    return 'Enter the account holder name.';
  }
  if (!account) {
    return 'Enter the bank account number.';
  }
  if (!isValidBankAccount(account)) {
    return 'Account number must be 9 to 18 digits.';
  }
  if (!confirm) {
    return 'Confirm the bank account number.';
  }
  if (account !== confirm) {
    return 'Account number and confirmation do not match.';
  }
  if (!ifsc) {
    return 'Enter the IFSC code.';
  }
  if (!isValidIfsc(ifsc)) {
    return 'Enter a valid IFSC (e.g. HDFC0001234).';
  }
  if (input.requireBankName && bankName.length < 2) {
    return 'Enter the bank name.';
  }
  return null;
}

export function authTargetError(
  method: 'email' | 'mobile' | 'whatsapp',
  email: string,
  phone: string,
): string | null {
  if (method === 'email') {
    const e = normalizeEmail(email);
    if (!e) {
      return 'Enter your email address.';
    }
    if (!isValidEmail(e)) {
      return 'Enter a valid email address.';
    }
    return null;
  }
  const p = digitsOnly(phone);
  if (!p) {
    return 'Enter your mobile number.';
  }
  if (!isValidIndianMobile(p)) {
    return 'Enter a 10-digit mobile number.';
  }
  return null;
}
