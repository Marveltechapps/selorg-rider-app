import React from 'react';
import {DepositSheet} from './DepositSheet';
import {CancelOrderSheet} from './CancelOrderSheet';
import {LanguageSheet} from './LanguageSheet';
import {BulkExceptionSheet} from './BulkExceptionSheet';

export {BottomSheet} from './BottomSheet';
export {
  DepositSheet,
  CancelOrderSheet,
  LanguageSheet,
  BulkExceptionSheet,
};

/** Phone-level overlay sheets, mounted once above the navigator. */
export function GlobalSheets() {
  return (
    <>
      <DepositSheet />
      <CancelOrderSheet />
      <LanguageSheet />
      <BulkExceptionSheet />
    </>
  );
}
