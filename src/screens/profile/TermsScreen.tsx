import React from 'react';
import {LegalScreen} from './LegalScreen';
import {TERMS} from '../../mock';

export function TermsScreen() {
  return (
    <LegalScreen
      title="Terms of Service"
      dateLine="Effective 1 Jan 2026"
      sections={TERMS}
    />
  );
}
