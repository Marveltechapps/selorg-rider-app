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
  IncomingOrderPayload,
  LoginMethod,
  Order,
  OrderItem,
  PayMethod,
  ShiftSlot,
  VehicleType,
} from '../types';

/** The slice of state that belongs to one order's delivery flow. */
export interface OrderFlowState {
  flowScreen: FlowScreen;
  checked: Record<number, boolean>;
  photoTaken: boolean;
  bagItems: OrderItem[];
  cancelStage: null | 'form' | 'done';
  cancelReason: CancelReasonId | null;
  cancelNote: string;
}

export interface RiderState {
  sessionReady: boolean;
  isAuthenticated: boolean;

  authIntent: AuthIntent;
  accountStatus: AccountStatus;
  /** Server said `rejected`; accountStatus stays 'none' so onboarding gates still apply. */
  accountRejected: boolean;
  loginMethod: LoginMethod;
  loginNotFound: boolean;
  phone: string;
  email: string;
  otp: string;
  otpError: string;
  authBusy: boolean;

  isOnline: boolean;
  isOnBreak: boolean;
  shiftSheetOpen: boolean;
  activeShiftId: string | null;
  pickedShiftId: string | null;
  booked: Record<string, boolean>;
  shifts: ShiftSlot[];

  /**
   * The order the rider is currently working. A rider may hold several accepted
   * orders at once (see `flowByOrder`); this is the one whose flow is mirrored
   * into the top-level fields below.
   */
  activeId: string | null;
  /**
   * Saved delivery-flow progress per accepted order, so switching between them
   * does not lose which items were checked or which step they were on. The
   * active order's entry is mirrored into the top-level fields so every screen
   * can keep reading `state.flowScreen` / `state.checked` unchanged.
   */
  flowByOrder: Record<string, OrderFlowState>;
  flowScreen: FlowScreen;
  checked: Record<number, boolean>;
  photoTaken: boolean;
  orders: Order[];
  bagItems: OrderItem[];
  ordersLoading: boolean;
  ordersError: string;

  obName: string;
  obEmail: string;
  obHub: string | null;
  obHubName: string;
  obVehicle: string | null;
  obVehicleNo: string;
  obDocs: Record<string, boolean>;
  obKit: Record<string, boolean>;
  obVideo: boolean;
  /** Bank onboarding — never store full account numbers here. */
  obBankHolder: string;
  obBankIfsc: string;
  obBankName: string;
  obBankBranch: string;
  obBankAccountMasked: string;
  obBankSaved: boolean;
  onboarded: boolean;
  locStage: 'idle' | 'locating' | 'ready';

  epName: string;
  epEmail: string;
  epVehicle: string;
  epHubId: string | null;

  prev: 'home' | 'profile';

  floatingCash: number;
  extraTxns: FloatTxn[];
  depositStage: null | 'form' | 'done';
  depositAmt: string;
  depositError: string;
  depositedAmt: number | '';
  depositRef: string;
  depositMethodName: string;
  payMethod: PayMethod;

  contactVia: ContactVia;
  chat: ChatMessage[];
  chatInput: string;

  cancelStage: null | 'form' | 'done';
  cancelReason: CancelReasonId | null;
  cancelNote: string;

  toggles: {push: boolean; location: boolean; sound: boolean};
  language: string;
  langOpen: boolean;

  vehicleType: VehicleType;
  bulkBatchId: string;
  bulkOrders: Array<{
    id: string;
    customer: string;
    num: string;
    addr: string;
    bag: string;
    dist: string;
    eta: string;
    items: number;
    orderId?: string;
    latitude?: number | null;
    longitude?: number | null;
  }>;
  bulkHubName: string;
  bulkSummary: {distance: string; duration: string; earning: number};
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

  historyFilter: 'all' | 'standard' | 'bulk';

  incomingOrder: IncomingOrderPayload | null;
  incomingOrderQueue: IncomingOrderPayload[];
  seenOrderIds: string[];
  pendingNotificationOrderId: string | null;

  docsRequiredItems: string[];
  docsRequiredMessage: string;
}

export const initialState: RiderState = {
  sessionReady: false,
  isAuthenticated: false,

  authIntent: null,
  accountStatus: 'none',
  accountRejected: false,
  loginMethod: 'mobile',
  loginNotFound: false,
  phone: '',
  email: '',
  otp: '',
  otpError: '',
  authBusy: false,

  isOnline: false,
  isOnBreak: false,
  shiftSheetOpen: false,
  activeShiftId: null,
  pickedShiftId: null,
  booked: {},
  shifts: [],

  activeId: null,
  flowByOrder: {},
  flowScreen: null,
  checked: {},
  photoTaken: false,
  orders: [],
  bagItems: [],
  ordersLoading: false,
  ordersError: '',

  obName: '',
  obEmail: '',
  obHub: null,
  obHubName: '',
  obVehicle: null,
  obVehicleNo: '',
  obDocs: {},
  obKit: {},
  obVideo: false,
  obBankHolder: '',
  obBankIfsc: '',
  obBankName: '',
  obBankBranch: '',
  obBankAccountMasked: '',
  obBankSaved: false,
  onboarded: false,
  locStage: 'idle',

  epName: '',
  epEmail: '',
  epVehicle: '',
  epHubId: null,

  prev: 'profile',

  floatingCash: 0,
  extraTxns: [],
  depositStage: null,
  depositAmt: '',
  depositError: '',
  depositedAmt: '',
  depositRef: '',
  depositMethodName: 'UPI',
  payMethod: 'upi',

  contactVia: null,
  chat: [],
  chatInput: '',

  cancelStage: null,
  cancelReason: null,
  cancelNote: '',

  toggles: {push: true, location: true, sound: true},
  language: 'en',
  langOpen: false,

  vehicleType: 'bike',
  bulkBatchId: '',
  bulkOrders: [],
  bulkHubName: '',
  bulkSummary: {distance: '—', duration: '—', earning: 0},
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

  incomingOrder: null,
  incomingOrderQueue: [],
  seenOrderIds: [],
  pendingNotificationOrderId: null,

  docsRequiredItems: [],
  docsRequiredMessage: '',
};
