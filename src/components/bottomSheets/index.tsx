import React from 'react';
import {ShiftSelectSheet} from './ShiftSelectSheet';
import {DepositSheet} from './DepositSheet';
import {CancelOrderSheet} from './CancelOrderSheet';
import {LanguageSheet} from './LanguageSheet';
import {BulkExceptionSheet} from './BulkExceptionSheet';

export {BottomSheet} from './BottomSheet';
export {
  ShiftSelectSheet,
  DepositSheet,
  CancelOrderSheet,
  LanguageSheet,
  BulkExceptionSheet,
};

/** All five phone-level overlay sheets, mounted once above the navigator. */
export function GlobalSheets() {
  return (
    <>
      <ShiftSelectSheet />
      <DepositSheet />
      <CancelOrderSheet />
      <LanguageSheet />
      <BulkExceptionSheet />
    </>
  );
}
