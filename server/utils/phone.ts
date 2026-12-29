import {
  normalizeSignupDigits,
  validateSignupPhone,
} from "../../app/utils/signupValidation";

export function normalizePhoneDigits(raw: string): string {
  return normalizeSignupDigits(raw).replace(/\D/g, "");
}

export function canonicalPhoneDigits(raw: string): string {
  let digits = normalizePhoneDigits(raw);
  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }
  // Treat +20010xxxxxxxx / 0020010xxxxxxxx identically to 010xxxxxxxx
  if (/^2001[0125]\d{8}$/.test(digits)) {
    return digits.slice(2);
  }
  // Treat +2010xxxxxxxx / 002010xxxxxxxx / 2010xxxxxxxx identically to 010xxxxxxxx
  if (/^201[0125]\d{8}$/.test(digits)) {
    return `0${digits.slice(2)}`;
  }
  return digits;
}

export function phonesMatch(
  a: string | null | undefined,
  b: string | null | undefined,
): boolean {
  if (!a || !b) return false;
  const ca = canonicalPhoneDigits(a);
  const cb = canonicalPhoneDigits(b);
  return Boolean(ca && cb && ca === cb);
}

export function buildTechnicalPhoneEmail(rawPhone: string): string {
  const digits = canonicalPhoneDigits(rawPhone);
  return `phone.${digits}@phone.menujet.app`;
}

export function isValidPhoneInput(raw: string): boolean {
  return validateSignupPhone(raw) === null;
}

export function getPhoneSuffixPattern(raw: string): string {
  const digits = canonicalPhoneDigits(raw);
  return digits.slice(-9);
}
