import type {DocDef, Hub, KitItem, VehicleOption} from '../types';

/** `HUBS` */
export const HUBS: Hub[] = [
  {
    id: 'kor',
    name: 'Koramangala Darkstore',
    dist: '1.2 km',
    addr: '80 Feet Rd, 4th Block, Koramangala',
    bays: '6 dispatch bays',
  },
  {
    id: 'hsr',
    name: 'HSR Layout Darkstore',
    dist: '3.4 km',
    addr: '27th Main, Sector 2, HSR Layout',
    bays: '4 dispatch bays',
  },
  {
    id: 'ind',
    name: 'Indiranagar Darkstore',
    dist: '5.1 km',
    addr: '100 Feet Rd, Indiranagar',
    bays: '5 dispatch bays',
  },
];

/** `DOC_LIST` */
export const DOC_LIST: DocDef[] = [
  {code: 'aadhar', label: 'Aadhaar Card', icon: '🪪', sub: 'Front & back photo'},
  {code: 'pan', label: 'PAN Card', icon: '💳', sub: 'Front side'},
  {
    code: 'dl',
    label: 'Driving License',
    icon: '🚗',
    sub: 'Valid 2-wheeler licence',
  },
  {
    code: 'rc',
    label: 'Vehicle RC',
    icon: '📃',
    sub: 'Registration certificate',
  },
  {
    code: 'ins',
    label: 'Vehicle Insurance',
    icon: '🛡',
    sub: 'Active policy document',
  },
];

/** `KIT_LIST` */
export const KIT_LIST: KitItem[] = [
  {id: 'bag', label: 'Insulated delivery bag', icon: '🛍'},
  {id: 'tshirt', label: 'Selorg uniform t-shirt', icon: '👕'},
  {id: 'id', label: 'Rider ID card', icon: '🪪'},
  {id: 'helmet', label: 'Safety helmet', icon: '⛑'},
];

/** `VEHICLES` */
export const VEHICLES: VehicleOption[] = [
  {id: 'bike', label: 'Motorbike', icon: '🏍'},
  {id: 'scooter', label: 'Scooter', icon: '🛵'},
  {id: 'ev', label: 'Electric Vehicle', icon: '⚡'},
  {id: 'cycle', label: 'Bicycle', icon: '🚲'},
];

/** onboarding welcome step list */
export const OB_STEPS = [
  {icon: '👤', label: 'Personal details', n: '1'},
  {icon: '🛵', label: 'Vehicle information', n: '2'},
  {icon: '🏬', label: 'Choose your hub', n: '3'},
  {icon: '📄', label: 'Upload documents', n: '4'},
  {icon: '🎓', label: 'Training & kit', n: '5'},
];
