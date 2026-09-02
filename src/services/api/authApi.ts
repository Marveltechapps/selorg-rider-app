import type {LoginMethod} from '../../types';
import {mockDelay} from './client';

export interface AuthApi {
  sendOtp(method: LoginMethod, target: string): Promise<{ok: true}>;
  verifyOtp(
    target: string,
    otp: string,
  ): Promise<{ok: boolean; error?: string}>;
}

export const authApi: AuthApi = {
  sendOtp: () => mockDelay({ok: true}),
  // Demo rule from the HTML: phone `9000000000` always fails OTP verification.
  verifyOtp: (target, otp) =>
    mockDelay(
      target.replace(/\D/g, '') === '9000000000'
        ? {ok: false, error: 'Incorrect code. Please try again.'}
        : {ok: otp.length === 4},
    ),
};
