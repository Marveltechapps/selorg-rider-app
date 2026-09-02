import {DEFAULT_FLOAT_CASH, SUPPORT_GREETING} from '../mock';
import type {
  AccountStatus,
  AuthIntent,
  BulkBatchStatus,
  BulkExceptionReasonId,
  BulkStopPhase,
  BulkStopStatus,
  CancelReasonId,
  ChatMessage,
  ContactVia,
  FloatTxn,
  FlowScreen,
  LoginMethod,
  PayMethod,
  VehicleType,
} from '../types';

export interface RiderState {
  // auth
  authIntent: AuthIntent;
  accountStatus: AccountStatus;
  loginMethod: LoginMethod;
  loginNotFound: boolean;
  phone: string;
  email: string;
  otp: string;
  otpError: string;

  // shift / online
  isOnline: boolean;
  shiftSheetOpen: boolean;
  activeShiftId: string | null;
  pickedShiftId: string | null;
  booked: Record<string, boolean>;

  // standard delivery flow
  activeId: string | null;
  flowScreen: FlowScreen;
  checked: Record<number, boolean>;
  photoTaken: boolean;

  // onboarding
  obName: string;
  obEmail: string;
  obHub: string | null;
  obVehicle: string | null;
  obVehicleNo: string;
  obDocs: Record<string, boolean>;
  obKit: Record<string, boolean>;
  obVideo: boolean;
  onboarded: boolean;
  locStage: 'idle' | 'locating' | 'ready';

  // profile identity
  epName: string;
  epEmail: string;
  epVehicle: string;

  // secondary-screen back target
  prev: 'home' | 'profile';

  // floating cash / deposit
  floatingCash: number;
  extraTxns: FloatTxn[];
  depositStage: null | 'form' | 'done';
  depositAmt: string;
  depositError: string;
  depositedAmt: number | '';
  depositRef: string;
  depositMethodName: string;
  payMethod: PayMethod;

  // support
  contactVia: ContactVia;
  chat: ChatMessage[];
  chatInput: string;

  // cancel-order sheet
  cancelStage: null | 'form' | 'done';
  cancelReason: CancelReasonId | null;
  cancelNote: string;

  // settings
  toggles: {push: boolean; location: boolean; sound: boolean};
  language: string;
  langOpen: boolean;

  // bulk delivery
  vehicleType: VehicleType;
  bulkBatchStatus: BulkBatchStatus;
  bulkLoaded: Record<string, boolean>;
  bulkStatuses: Record<number, BulkStopStatus>;
  bulkStopPhase: BulkStopPhase;
  bulkSearch: string;
  bulkFilter: 'all' | 'current' | 'pending' | 'delivered' | 'failed';
  bulkExceptionOpen: boolean;
  bulkExceptionTarget: number | null;
  bulkExceptionReason: BulkExceptionReasonId | null;
  bulkExceptionNote: string;
  bulkDetailIdx: number | null;
  bulkPhotoTaken: boolean;
  bulkReturnTo: 'BulkActive' | 'BulkOverview' | 'BulkAllStops';

  // history
  historyFilter: 'all' | 'standard' | 'bulk';
}

export const initialState: RiderState = {
  authIntent: null,
  accountStatus: 'none',
  loginMethod: 'mobile',
  loginNotFound: false,
  phone: '',
  email: '',
  otp: '',
  otpError: '',

  isOnline: false,
  shiftSheetOpen: false,
  activeShiftId: null,
  pickedShiftId: null,
  booked: {},

  activeId: null,
  flowScreen: null,
  checked: {},
  photoTaken: false,

  obName: '',
  obEmail: '',
  obHub: null,
  obVehicle: null,
  obVehicleNo: '',
  obDocs: {},
  obKit: {},
  obVideo: false,
  onboarded: false,
  locStage: 'idle',

  epName: 'Arjun Mehta',
  epEmail: 'arjun.m@selorg.in',
  epVehicle: 'KA 01 AB 1234',

  prev: 'profile',

  floatingCash: DEFAULT_FLOAT_CASH,
  extraTxns: [],
  depositStage: null,
  depositAmt: '',
  depositError: '',
  depositedAmt: '',
  depositRef: '',
  depositMethodName: 'UPI',
  payMethod: 'upi',

  contactVia: null,
  chat: [{me: false, text: SUPPORT_GREETING}],
  chatInput: '',

  cancelStage: null,
  cancelReason: null,
  cancelNote: '',

  toggles: {push: true, location: true, sound: true},
  language: 'English',
  langOpen: false,

  vehicleType: 'auto',
  bulkBatchStatus: 'assigned',
  bulkLoaded: {},
  bulkStatuses: {},
  bulkStopPhase: 'toNav',
  bulkSearch: '',
  bulkFilter: 'all',
  bulkExceptionOpen: false,
  bulkExceptionTarget: null,
  bulkExceptionReason: null,
  bulkExceptionNote: '',
  bulkDetailIdx: null,
  bulkPhotoTaken: false,
  bulkReturnTo: 'BulkActive',

  historyFilter: 'all',
};
