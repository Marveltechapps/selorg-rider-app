import React from 'react';
import {LegalScreen} from './LegalScreen';
import {PRIVACY} from '../../mock';

export function PrivacyScreen() {
  return (
    <LegalScreen
      title="Privacy Policy"
      dateLine="Last updated 12 Feb 2026"
      sections={PRIVACY}
    />
  );
}
