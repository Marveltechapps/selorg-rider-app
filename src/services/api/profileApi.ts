import type {
  DocumentDto,
  HubDto,
  OnboardingStateDto,
  RiderProfileDto,
  TrainingVideoDto,
  UploadFileDto,
} from '../../types/api';
import {request, requestMultipart, type ApiResult} from './client';

export type KycDocumentType = 'aadhar' | 'pan' | 'dl' | 'rc' | 'ins';
export type KycDocumentSide = 'front' | 'back';

export const profileApi = {
  /** Rider profile (name, vehicle, hub, float) — not the workforce `/user/profile` shape. */
  getProfile(): Promise<ApiResult<RiderProfileDto>> {
    return request<RiderProfileDto>('/picker/profile');
  },

  updateProfile(
    body: Partial<{
      name: string;
      email: string;
      phone: string;
      photoUrl: string;
      vehicleType: string;
      vehicleRegistrationNumber: string;
      hubId: string;
      age: number;
      gender: string;
      upiId: string;
    }>,
  ): Promise<ApiResult<RiderProfileDto>> {
    return request<RiderProfileDto>('/picker/profile', {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  },

  getOnboardingState(): Promise<ApiResult<OnboardingStateDto>> {
    return request<OnboardingStateDto>('/picker/onboarding/state');
  },

  submitOnboarding(body?: {
    acceptedTermsVersion?: string;
    acceptedPrivacyVersion?: string;
  }): Promise<ApiResult<unknown>> {
    return request('/picker/onboarding/submit', {
      method: 'POST',
      body: JSON.stringify(body ?? {}),
      idempotent: true,
    });
  },

  acknowledgeKit(
    items: string[],
    hubId?: string,
  ): Promise<ApiResult<unknown>> {
    return request('/picker/onboarding/kit-ack', {
      method: 'POST',
      body: JSON.stringify({items, hubId}),
    });
  },

  listHubs(coords?: {
    lat: number;
    lng: number;
  }): Promise<ApiResult<HubDto[]>> {
    const q =
      coords && Number.isFinite(coords.lat) && Number.isFinite(coords.lng)
        ? `?lat=${coords.lat}&lng=${coords.lng}`
        : '';
    return request<HubDto[]>(`/picker/work-locations${q}`);
  },

  listDocuments(): Promise<ApiResult<DocumentDto[]>> {
    return request<DocumentDto[]>('/picker/documents');
  },

  getKycStatus(): Promise<ApiResult<{
    documents: DocumentDto[];
    faceVerificationStatus: string;
    vehicleCheckStatus: string;
  }>> {
    return request('/picker/kyc-status');
  },

  /** Multipart KYC upload — form field `file`, plus `type` and `side` (Aadhaar / PAN). */
  uploadDocument(
    type: KycDocumentType,
    photoUri: string,
    opts?: {side?: KycDocumentSide; fileName?: string; mimeType?: string},
  ): Promise<ApiResult<DocumentDto>> {
    const ext = (opts?.fileName || photoUri).split('.').pop()?.toLowerCase();
    const mime =
      opts?.mimeType ||
      (ext === 'png'
        ? 'image/png'
        : ext === 'webp'
          ? 'image/webp'
          : ext === 'heic' || ext === 'heif'
            ? 'image/heic'
        : ext === 'pdf'
          ? 'application/pdf'
          : 'image/jpeg');
    const name =
      opts?.fileName ||
      `${type}${opts?.side ? `-${opts.side}` : ''}.${
        ext === 'png' || ext === 'pdf' || ext === 'webp' || ext === 'heic'
          ? ext
          : 'jpg'
      }`;

    const form = new FormData();
    form.append('file', {
      uri: photoUri,
      type: mime,
      name,
    } as unknown as Blob);
    // Send both keys — some RN FormData builds overwrite `type` with the file MIME.
    form.append('documentType', type);
    form.append('type', type);
    if (opts?.side) {
      form.append('side', opts.side);
    }
    form.append('fileName', name);

    return requestMultipart<DocumentDto>('/picker/documents', form);
  },

  /** Selfie for face re-verification: upload (purpose `face`), then submit the URL. */
  async submitFacePhoto(
    photoUri: string,
    opts?: {fileName?: string; mimeType?: string},
  ): Promise<ApiResult<unknown>> {
    const upload = await profileApi.uploadAvatar(photoUri, opts, 'face');
    if (!upload.ok || !upload.data?.url) {
      return {ok: false, data: null, error: upload.error || 'Photo upload failed'};
    }
    return request('/picker/verify/face', {
      method: 'POST',
      body: JSON.stringify({imageUrl: upload.data.url}),
    });
  },

  listBankAccounts(): Promise<
    ApiResult<
      Array<{
        id: string;
        accountHolderName?: string;
        bankName?: string | null;
        accountNumberMasked?: string;
        ifscCode?: string;
        branchName?: string | null;
        isPrimary?: boolean;
        verificationStatus?: string;
        label?: string;
      }>
    >
  > {
    return request('/picker/bank/accounts');
  },

  addBankAccount(body: {
    accountHolderName: string;
    accountNumber: string;
    ifscCode: string;
    bankName?: string;
    branchName?: string;
  }): Promise<ApiResult<unknown>> {
    return request('/picker/bank/accounts', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  /** Multipart image upload — field `file`, purpose `avatar` (default) or `face`. */
  uploadAvatar(
    photoUri: string,
    opts?: {fileName?: string; mimeType?: string},
    purpose: 'avatar' | 'face' = 'avatar',
  ): Promise<ApiResult<UploadFileDto>> {
    const ext = (opts?.fileName || photoUri).split('.').pop()?.toLowerCase();
    const mime =
      opts?.mimeType ||
      (ext === 'png'
        ? 'image/png'
        : ext === 'webp'
          ? 'image/webp'
          : ext === 'heic' || ext === 'heif'
            ? 'image/heic'
            : 'image/jpeg');
    const name =
      opts?.fileName ||
      `${purpose}.${ext === 'png' || ext === 'webp' || ext === 'heic' ? ext : 'jpg'}`;
    const form = new FormData();
    form.append('file', {
      uri: photoUri,
      type: mime,
      name,
    } as unknown as Blob);
    form.append('purpose', purpose);
    return requestMultipart<UploadFileDto>('/picker/uploads', form);
  },

  listTrainingVideos(
    warehouseKey?: string,
  ): Promise<ApiResult<TrainingVideoDto[]>> {
    const q = warehouseKey
      ? `?warehouseKey=${encodeURIComponent(warehouseKey)}`
      : '';
    return request<TrainingVideoDto[]>(`/picker/training/videos${q}`, {
      skipAuth: true,
    });
  },

  updateTrainingProgress(
    videoId: string,
    progress: number,
  ): Promise<ApiResult<{trainingProgress?: number; trainingCompleted?: boolean}>> {
    return request('/picker/training/watch-progress', {
      method: 'PUT',
      body: JSON.stringify({videoId, progress}),
    });
  },
};
