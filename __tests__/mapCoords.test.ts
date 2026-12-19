import {applyDetailCoords, pinFromHubs} from '../src/utils/mapCoords';
import type {Order} from '../src/types';
import type {OrderDetailDto} from '../src/types/api';

const order: Order = {
  id: '1',
  num: '#1',
  raw: '1',
  payout: 40,
  pickup: 'Adyar Darkstore',
  bay: '',
  deliver: 'Lattice Bridge Road',
  distance: '2 km',
  pickupDistance: '',
  time: '10 min',
  items: 1,
  priority: false,
};

describe('darkstore map pin', () => {
  it('reads GeoJSON pickup coordinates from order detail', () => {
    const detail = {
      id: '1',
      num: '#1',
      payout: 40,
      deliver: 'Lattice Bridge Road',
      pickup: {
        name: 'Adyar Darkstore',
        location: {coordinates: [80.2206, 13.0067]},
      },
    } as OrderDetailDto;
    const enriched = applyDetailCoords(order, detail);
    expect(enriched.pickupCoords).toEqual({
      latitude: 13.0067,
      longitude: 80.2206,
    });
  });

  it('pins the rider hub when the order has no pickup coordinates', () => {
    const pin = pinFromHubs(
      [
        {
          id: '64b1c0a0e1d2f3a4b5c6d7e8',
          name: 'Adyar Darkstore',
          coordinates: {latitude: 13.0067, longitude: 80.2206},
        },
      ],
      '64b1c0a0e1d2f3a4b5c6d7e8',
      'Adyar Darkstore',
    );
    expect(pin).toEqual({latitude: 13.0067, longitude: 80.2206});
  });
});
