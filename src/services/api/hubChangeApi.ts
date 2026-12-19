import {request, type ApiResult} from './client';

export interface HubChangeStatus {
  current: {id: string | null; name: string | null; address: string | null};
  locked: boolean;
  request: {
    status: 'pending' | 'rejected';
    toHubKey: string;
    toHubName: string;
    fromHubName: string | null;
    reason: string;
    requestedAt: string;
    decisionNote: string | null;
  } | null;
  notice: {
    fromHubName: string | null;
    toHubName: string;
    changedAt: string;
    acknowledged: boolean;
  } | null;
}

export const hubChangeApi = {
  get(): Promise<ApiResult<HubChangeStatus>> {
    return request<HubChangeStatus>('/picker/hub-change');
  },
  requestChange(hubId: string, reason: string): Promise<ApiResult<HubChangeStatus>> {
    return request<HubChangeStatus>('/picker/hub-change', {
      method: 'POST',
      body: JSON.stringify({hubId, reason}),
    });
  },
  acknowledge(): Promise<ApiResult<HubChangeStatus>> {
    return request<HubChangeStatus>('/picker/hub-change/acknowledge', {
      method: 'POST',
      body: JSON.stringify({}),
    });
  },
};
