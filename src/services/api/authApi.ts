import type {LoginMethod} from '../../types';
import {request, saveToken, clearToken} from './client';

export interface AuthApi {
  sendOtp(method: LoginMethod, target: string): Promise<{ok: true}>;
  verifyOtp(
    target: string,
    otp: string,
  ): Promise<{ok: boolean; error?: string}>;
  logout(): void;
}

function isEmail(target: string): boolean {
  return target.includes('@');
}

export const authApi: AuthApi = {
  async sendOtp(method, target) {
    if (method === 'email' || isEmail(target)) {
      await request('/picker/auth/send-otp-email', {
        method: 'POST',
        body: JSON.stringify({email: target}),
      });
    } else {
      await request('/picker/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({
          phone: target,
          preferredChannel: method === 'whatsapp' ? 'whatsapp' : 'sms',
        }),
      });
    }
    return {ok: true};
  },

  async verifyOtp(target, otp) {
    if (isEmail(target)) {
      const result = await request<{token: string}>('/picker/auth/verify-otp-email', {
        method: 'POST',
        body: JSON.stringify({email: target, otp}),
      });
      if (result.ok && result.data?.token) {
        saveToken(result.data.token);
      }
      return result.ok ? {ok: true} : {ok: false, error: result.error};
    }

    const result = await request<{token: string}>('/picker/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({phone: target, otp}),
    });
    if (result.ok && result.data?.token) {
      saveToken(result.data.token);
    }
    return result.ok ? {ok: true} : {ok: false, error: result.error};
  },

  logout() {
    clearToken();
  },
};
