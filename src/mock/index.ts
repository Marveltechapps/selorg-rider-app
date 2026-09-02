export * from './orders';
export * from './bulk';
export * from './onboarding';
export * from './shifts';
export * from './earnings';
export * from './history';
export * from './support';
export * from './finance';

export const CANCEL_REASONS = [
  {
    id: 'unreachable' as const,
    label: 'Customer not reachable',
    sub: 'No answer after multiple calls',
  },
  {
    id: 'refused' as const,
    label: 'Customer refused delivery',
    sub: 'Order declined at the door',
  },
  {
    id: 'address' as const,
    label: 'Wrong or incomplete address',
    sub: 'Location could not be found',
  },
  {
    id: 'asked' as const,
    label: 'Customer asked to cancel',
    sub: 'Requested cancellation directly',
  },
  {
    id: 'vehicle' as const,
    label: 'Vehicle breakdown / safety issue',
    sub: 'Unable to continue the trip',
  },
  {id: 'other' as const, label: 'Other reason', sub: 'Add a note for support'},
];

export const BULK_EXCEPTION_REASONS = [
  {id: 'unreachable' as const, label: 'Customer not reachable'},
  {id: 'refused' as const, label: 'Customer refused delivery'},
  {id: 'address' as const, label: 'Wrong or incomplete address'},
  {id: 'other' as const, label: 'Other reason'},
];

export const SETTINGS_ROWS = [
  {
    id: 'push',
    icon: '🔔',
    label: 'Push notifications',
    kind: 'toggle' as const,
  },
  {
    id: 'location',
    icon: '📍',
    label: 'Location sharing',
    kind: 'toggle' as const,
  },
  {
    id: 'sound',
    icon: '🔊',
    label: 'Order sound alerts',
    kind: 'toggle' as const,
  },
  {id: 'lang', icon: '🌐', label: 'Language', kind: 'value' as const},
  {id: 'privacy', icon: '🛡', label: 'Privacy Policy', kind: 'link' as const},
  {id: 'terms', icon: '📜', label: 'Terms of Service', kind: 'link' as const},
  {
    id: 'version',
    icon: 'ℹ️',
    label: 'App version',
    kind: 'value' as const,
    value: 'v1.0.0',
  },
];
