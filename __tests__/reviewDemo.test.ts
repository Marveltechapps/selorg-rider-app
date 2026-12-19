import {afterEach, beforeEach, describe, expect, it, jest} from '@jest/globals';
import {REVIEW_DEMO_OTP, REVIEW_DEMO_PHONE, reviewDemoCoords} from '../src/demo/reviewDemo';
import {authApi} from '../src/services/api/authApi';
import {clearToken, getToken, request, saveToken} from '../src/services/api/client';
import {orderApi} from '../src/services/api/orderApi';
import {profileApi} from '../src/services/api/profileApi';
import {riderApi} from '../src/services/api/riderApi';
import {loadOrderChat, sendOrderChat} from '../src/services/orderChat';

const realFetch = globalThis.fetch;
const fetchMock = jest.fn(async () => {
  throw new Error('network blocked in test');
});

async function login() {
  await authApi.sendOtp('mobile', REVIEW_DEMO_PHONE);
  return authApi.verifyOtp('mobile', REVIEW_DEMO_PHONE, REVIEW_DEMO_OTP, 'login');
}

describe('app review demo account', () => {
  beforeEach(async () => {
    fetchMock.mockClear();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    await clearToken();
  });
  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  it('signs in with the fixed number and OTP, without the network', async () => {
    const sent = await authApi.sendOtp('mobile', REVIEW_DEMO_PHONE);
    expect(sent.ok).toBe(true);
    const result = await login();
    expect(result.ok).toBe(true);
    expect(result.data.nextScreen).toBe('main');
    expect(result.data.user.workforceRole).toBe('rider');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects a wrong OTP on the demo number', async () => {
    const result = await authApi.verifyOtp('mobile', REVIEW_DEMO_PHONE, '0000', 'login');
    expect(result.ok).toBe(false);
    expect(result.appCode).toBe('INCORRECT_OTP');
    expect(getToken()).toBeNull();
  });

  it('sends every other number to the backend, even with the demo OTP', async () => {
    const sent = await authApi.sendOtp('mobile', '9811100101');
    expect(sent.ok).toBe(false);
    const result = await authApi.verifyOtp('mobile', '9811100101', REVIEW_DEMO_OTP, 'login');
    expect(result.ok).toBe(false);
    expect(fetchMock).toHaveBeenCalled();
    expect(getToken()).toBeNull();
  });

  it('leaves a real session on the network', async () => {
    saveToken('real-jwt');
    expect((await riderApi.getDashboardToday()).ok).toBe(false);
    expect(fetchMock).toHaveBeenCalled();
  });

  it('completes a delivery from go-online to earnings', async () => {
    await login();
    expect(await orderApi.listAvailable('all')).toHaveLength(0);
    await riderApi.goOnline();
    const offers = await orderApi.listAvailable('all');
    expect(offers).toHaveLength(3);
    const {id, payout} = offers[0];

    expect((await orderApi.accept(id)).ok).toBe(true);
    expect((await orderApi.accept(id)).ok).toBe(false);
    expect((await orderApi.markArrivedAtStore(id)).ok).toBe(true);
    expect((await orderApi.getBagItems(id)).length).toBeGreaterThan(0);
    expect((await orderApi.confirmPickup(id)).ok).toBe(true);
    await sendOrderChat(id, 'On my way');
    expect(await loadOrderChat(id)).toHaveLength(1);

    const photo = await orderApi.uploadProofPhoto(id, 'file:///proof.jpg');
    expect(photo.data.photoId).toMatch(/^[a-f\d]{24}$/i);
    const done = await orderApi.confirmDelivery(id, '', {
      photo: true,
      photoId: photo.data.photoId,
      // A reviewer is nowhere near Chennai.
      location: {latitude: 37.33, longitude: -122.01},
    });
    expect(done.ok).toBe(true);

    expect(await orderApi.listAvailable('all')).toHaveLength(2);
    expect(await riderApi.getHistory('all')).toHaveLength(1);
    expect((await riderApi.getEarningsSummary('today')).total).toBe(`₹${payout}`);
    expect((await riderApi.getDailyBreakdown('week'))[0].orders).toBe(1);
    expect((await riderApi.getWallet()).data.availableBalance).toBe(payout);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('cancels an order and refuses unknown calls instead of using the network', async () => {
    await login();
    await riderApi.goOnline();
    const [first] = await orderApi.listAvailable('all');
    await orderApi.accept(first.id);
    expect((await orderApi.cancel(first.id, 'other', 'test')).ok).toBe(true);
    expect(await orderApi.listAvailable('all')).toHaveLength(2);
    expect((await request('/picker/anything-new')).appCode).toBe('DEMO_UNAVAILABLE');
    expect((await riderApi.startFloatDeposit(100, 'upi')).ok).toBe(false);
    expect((await profileApi.listDocuments()).data).toHaveLength(5);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('accepts bank, document and selfie submissions on the device', async () => {
    await login();
    const saved = await profileApi.addBankAccount({
      accountHolderName: 'Demo',
      accountNumber: '123456789012',
      ifscCode: 'DEMO0000002',
    });
    expect(saved.ok).toBe(true);
    const [bank] = (await profileApi.listBankAccounts()).data;
    expect(bank.accountNumberMasked).toBe('•••• 9012');
    expect((await profileApi.uploadDocument('dl', 'file:///dl.jpg')).ok).toBe(true);
    expect((await profileApi.submitFacePhoto('file:///me.jpg')).ok).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('only gives a fallback position to the demo account', async () => {
    expect(reviewDemoCoords(null)).toBeNull();
    expect(reviewDemoCoords('a-real-rider-token')).toBeNull();
    await login();
    expect(reviewDemoCoords(getToken())).not.toBeNull();
  });

  it('starts fresh after logout and a new sign-in', async () => {
    await login();
    await riderApi.goOnline();
    const [first] = await orderApi.listAvailable('all');
    await orderApi.accept(first.id);
    await authApi.logout();
    expect(getToken()).toBeNull();
    await login();
    await riderApi.goOnline();
    expect(await orderApi.listAvailable('all')).toHaveLength(3);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
