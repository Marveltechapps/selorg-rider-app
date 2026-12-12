import {
  bankDetailsError,
  isValidBankAccount,
  isValidIfsc,
  maskBankAccount,
  normalizeIfsc,
  sanitizeBankAccount,
} from '../src/utils/validation';

describe('bank validation', () => {
  it('accepts a valid IFSC and normalizes case/spaces', () => {
    expect(normalizeIfsc(' hdfc0001234 ')).toBe('HDFC0001234');
    expect(isValidIfsc('HDFC0001234')).toBe(true);
    expect(isValidIfsc('HDFC1001234')).toBe(false);
    expect(isValidIfsc('HD1C0001234')).toBe(false);
  });

  it('accepts 9–18 digit account numbers only', () => {
    expect(sanitizeBankAccount('12ab34567890')).toBe('1234567890');
    expect(isValidBankAccount('123456789')).toBe(true);
    expect(isValidBankAccount('12345678')).toBe(false);
    expect(isValidBankAccount('1'.repeat(19))).toBe(false);
  });

  it('masks account numbers without exposing the full value', () => {
    expect(maskBankAccount('123456789012')).toBe('********9012');
  });

  it('rejects incomplete or mismatched bank details with clear errors', () => {
    expect(
      bankDetailsError({
        accountHolderName: '',
        accountNumber: '',
        confirmAccountNumber: '',
        ifscCode: '',
      }),
    ).toMatch(/holder/i);

    expect(
      bankDetailsError({
        accountHolderName: 'Arjun Mehta',
        accountNumber: '1234567890',
        confirmAccountNumber: '9999999999',
        ifscCode: 'HDFC0001234',
      }),
    ).toMatch(/match/i);

    expect(
      bankDetailsError({
        accountHolderName: 'Arjun Mehta',
        accountNumber: '1234567890',
        confirmAccountNumber: '1234567890',
        ifscCode: 'BADIFSC',
      }),
    ).toMatch(/IFSC/i);

    expect(
      bankDetailsError({
        accountHolderName: 'Arjun Mehta',
        accountNumber: '1234567890',
        confirmAccountNumber: '1234567890',
        ifscCode: 'HDFC0001234',
        bankName: 'HDFC Bank',
      }),
    ).toBeNull();
  });
});
