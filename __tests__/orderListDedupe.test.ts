import {dedupeOrdersById} from '../src/services/api/orderApi';
import type {Order} from '../src/types';

function stubOrder(id: string, stage = 'offered'): Order {
  return {
    id,
    num: `#${id}`,
    raw: id,
    payout: 40,
    pickup: 'Adyar',
    bay: 'R1',
    deliver: 'Street 1',
    distance: '1 km',
    pickupDistance: '0.2 km',
    time: '15 min',
    items: 3,
    priority: false,
    riderStage: stage,
    assignedToMe: false,
  };
}

describe('dedupeOrdersById', () => {
  it('keeps a single row per order id for store-wide lists', () => {
    const list = dedupeOrdersById([
      stubOrder('1001'),
      stubOrder('1001'),
      stubOrder('1002'),
      stubOrder('1001'),
    ]);
    expect(list.map(o => o.id)).toEqual(['1001', '1002']);
  });

  it('drops blank ids', () => {
    const list = dedupeOrdersById([
      stubOrder(''),
      stubOrder('1001'),
    ]);
    expect(list.map(o => o.id)).toEqual(['1001']);
  });
});
