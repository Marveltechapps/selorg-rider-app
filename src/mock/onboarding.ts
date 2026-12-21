import type {DocDef, Hub, KitItem, VehicleOption} from '../types';
import {brand} from '../brand';

/** Dummy darkstores — IDs/coords match backend hubs (Adyar is the live order spine). */
export const HUBS: Hub[] = [
  {
    id: 'DS-Adyar-01',
    name: 'Adyar Darkstore',
    dist: '0.8 km',
    addr: 'Lattice Bridge Road, Adyar, Chennai',
    bays: '8 dispatch bays',
    latitude: 13.0067,
    longitude: 80.2206,
  },
  {
    id: 'kor',
    name: 'Koramangala Darkstore',
    dist: '1.2 km',
    addr: '80 Feet Rd, 4th Block, Koramangala',
    bays: '6 dispatch bays',
    latitude: 12.9352,
    longitude: 77.6245,
  },
  {
    id: 'hsr',
    name: 'HSR Layout Darkstore',
    dist: '3.4 km',
    addr: '27th Main, Sector 2, HSR Layout',
    bays: '4 dispatch bays',
    latitude: 12.9116,
    longitude: 77.6473,
  },
  {
    id: 'ind',
    name: 'Indiranagar Darkstore',
    dist: '4.1 km',
    addr: '100 Feet Rd, Indiranagar',
    bays: '5 dispatch bays',
    latitude: 12.9784,
    longitude: 77.6408,
  },
];

/** Document types that require a front and a back photo. */
export const TWO_SIDED_DOC_CODES = ['aadhar', 'pan'] as const;

/** `DOC_LIST` */
export const DOC_LIST: DocDef[] = [
  {code: 'aadhar', label: 'Aadhaar Card', icon: 'id', sub: 'Front & back photo'},
  {code: 'pan', label: 'PAN Card', icon: 'pan', sub: 'Front & back photo'},
  {code: 'dl', label: 'Driving License', icon: 'dl', sub: 'Valid 2-wheeler licence'},
  {code: 'rc', label: 'Vehicle RC', icon: 'rc', sub: 'Registration certificate'},
  {code: 'ins', label: 'Vehicle Insurance', icon: 'ins', sub: 'Active policy document'},
];

/** Local training video on Training & kit (onboarding step 5). */
export const TRAINING_VIDEO_TITLE = 'Rider onboarding · 30 sec';
/** Seconds of watch time required before Review & Submit can unlock. */
export const TRAINING_REQUIRED_SECONDS = 30;

/** `KIT_LIST` */
export const KIT_LIST: KitItem[] = [
  {id: 'bag', label: 'Insulated delivery bag', icon: 'bag'},
  {id: 'tshirt', label: `${brand.displayName} uniform t-shirt`, icon: 'tshirt'},
  {id: 'id', label: 'Rider ID card', icon: 'id'},
  {id: 'helmet', label: 'Safety helmet', icon: 'helmet'},
];

/** `VEHICLES` — Auto / EV Auto are bulk-only; others are normal one-by-one. */
export const VEHICLES: VehicleOption[] = [
  {id: 'bike', label: 'Motorbike', icon: 'bike'},
  {id: 'scooter', label: 'Scooty', icon: 'scooter'},
  {id: 'auto', label: 'Auto', icon: 'auto'},
  {id: 'ev_auto', label: 'EV Auto', icon: 'ev_auto'},
  {id: 'cycle', label: 'Bicycle', icon: 'cycle'},
];

/** onboarding welcome step list */
export const OB_STEPS = [
  {icon: 'user', label: 'Personal details', n: '1'},
  {icon: 'scooter', label: 'Vehicle information', n: '2'},
  {icon: 'building', label: 'Choose your hub', n: '3'},
  {icon: 'doc', label: 'Upload documents', n: '4'},
  {icon: 'grad', label: 'Training & kit', n: '5'},
  {icon: 'bank', label: 'Bank details', n: '6'},
];
