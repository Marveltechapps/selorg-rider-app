import {describe, expect, it} from '@jest/globals';
import {reducer} from '../src/store/reducer';
import {initialState} from '../src/store/state';
import {mapOrder} from '../src/services/api/orderApi';
import {codCollectedForStop} from '../src/types/domain';
import type {OrderListItemDto} from '../src/types/api';

describe('delivery flow reducer', () => {
  it('does not mark a bulk stop delivered without a proof photo', () => {
    const start = {
      ...initialState,
      bulkOrders: [{id: 's1', bag: 'BAG-1'}] as typeof initialState.bulkOrders,
      bulkPhotoTaken: false,
      bulkStopPhase: 'arrived' as const,
    };
    const next = reducer(start, {type: 'CONFIRM_BULK_DELIVERY'});
    expect(next.bulkStatuses).toEqual({});
    expect(next.bulkBatchStatus).toBe(start.bulkBatchStatus);
  });

  it('marks the current stop delivered once the photo is taken', () => {
    const start = {
      ...initialState,
      bulkOrders: [
        {id: 's1', bag: 'BAG-1'},
        {id: 's2', bag: 'BAG-2'},
      ] as typeof initialState.bulkOrders,
      bulkPhotoTaken: true,
      bulkStopPhase: 'arrived' as const,
    };
    const next = reducer(start, {type: 'CONFIRM_BULK_DELIVERY'});
    expect(next.bulkStatuses[0]).toBe('delivered');
    expect(next.bulkPhotoTaken).toBe(false);
    expect(next.bulkStopPhase).toBe('toNav');
    expect(next.bulkBatchStatus).not.toBe('completed');
  });

  it('finishes the active order and clears the delivery flow', () => {
    const start = {
      ...initialState,
      activeId: 'order-1',
      photoTaken: true,
      flowScreen: 'photo' as const,
    };
    const next = reducer(start, {type: 'FINISH_FLOW'});
    expect(next.activeId).toBeNull();
    expect(next.photoTaken).toBe(false);
    expect(next.flowScreen).toBeNull();
  });

  it('sets break from the server instead of flipping it locally', () => {
    const online = {...initialState, isOnline: true, isOnBreak: false};
    const paused = reducer(online, {type: 'SET_BREAK', onBreak: true});
    expect(paused.isOnBreak).toBe(true);
    const resumed = reducer(paused, {type: 'SET_BREAK', onBreak: false});
    expect(resumed.isOnBreak).toBe(false);
  });

  it('includes the cash due when a bulk stop is cash on delivery', () => {
    expect(codCollectedForStop({codAmount: 320})).toBe(320);
    expect(codCollectedForStop({codAmount: 320.4})).toBe(320);
    expect(codCollectedForStop({codAmount: 0})).toBeUndefined();
    expect(codCollectedForStop(null)).toBeUndefined();
  });

  it('does not start a break while the rider is offline', () => {
    const next = reducer(initialState, {type: 'SET_BREAK', onBreak: true});
    expect(next.isOnBreak).toBe(false);
  });
});

describe('order API mapper', () => {
  it('keeps payout, COD and drop coordinates for the delivery card', () => {
    const dto = {
      id: '65f0a1b2c3d4e5f6a7b8c9d0',
      num: '1042',
      raw: '1042',
      payout: 48,
      pickup: 'Adyar Darkstore',
      deliver: '12 Lattice Bridge Road',
      deliverLatitude: 13.0067,
      deliverLongitude: 80.2206,
      paymentMode: 'cod',
      codAmount: 320,
      riderStage: 'picked_up',
      assignedToMe: true,
    } as OrderListItemDto;
    const order = mapOrder(dto);
    expect(order.num).toBe('#1042');
    expect(order.payout).toBe(48);
    expect(order.paymentMode).toBe('cod');
    expect(order.codAmount).toBe(320);
    expect(order.deliverCoords).toEqual({latitude: 13.0067, longitude: 80.2206});
    expect(order.assignedToMe).toBe(true);
  });
});
