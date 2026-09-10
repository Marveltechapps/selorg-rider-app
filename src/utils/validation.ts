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
