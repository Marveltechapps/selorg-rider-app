import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useReducer,
  useRef,
} from 'react';
import {SUPPORT_CANNED_REPLY} from '../mock';
import type {
  BulkExceptionReasonId,
  CancelReasonId,
  ContactVia,
  FlowScreen,
  LoginMethod,
  PayMethod,
} from '../types';
import {reducer} from './reducer';
import {initialState, RiderState} from './state';

type BulkReturn = 'BulkActive' | 'BulkOverview' | 'BulkAllStops';

interface RiderActions {
  patch(patch: Partial<RiderState>): void;

  // auth
  setAuthIntent(i: 'login' | 'signup'): void;
  toggleAuthIntent(): void;
  setLoginMethod(m: LoginMethod): void;
  setPhone(v: string): void;
  setEmail(v: string): void;
  setOtp(v: string): void;
  setOtpDigit(index: number, digit: string): void;
  resetOtp(): void;
  verifyOtp(): void;

  // shift / online
  goOffline(): void;
  openShiftSheet(): void;
  closeShiftSheet(): void;
  pickShift(id: string): void;
  startShift(): void;
  toggleBooked(id: string): void;

  // standard flow
  acceptOrder(orderId: string): void;
  setFlow(f: Exclude<FlowScreen, null>): void;
  toggleItem(index: number): void;
  togglePhoto(): void;
  finishFlow(): void;

  // onboarding
  setObName(v: string): void;
  setObEmail(v: string): void;
  setObVehicle(id: string): void;
  setObVehicleNo(v: string): void;
  setObHub(id: string): void;
  toggleObDoc(code: string): void;
  toggleObKit(id: string): void;
  playVideo(): void;
  enableLocation(): void;
  submitOnboard(): void;
  approveAccount(): void;
  resubmitDocs(): void;
  enterApp(): void;
  logout(): void;

  // profile / nav helpers
  setPrev(p: 'home' | 'profile'): void;

  // deposit
  openDeposit(): void;
  closeDeposit(): void;
  setDepositAmt(v: string): void;
  depositAll(): void;
  setPayMethod(m: PayMethod): void;
  confirmDeposit(): void;

  // support
  setContactVia(v: ContactVia): void;
  setChatInput(v: string): void;
  sendChat(): void;

  // cancel-order
  openCancel(): void;
  closeCancel(): void;
  setCancelReason(id: CancelReasonId): void;
  setCancelNote(v: string): void;
  confirmCancel(): void;
  finishCancel(): void;

  // settings
  toggleSetting(id: 'push' | 'location' | 'sound'): void;
  openLang(): void;
  closeLang(): void;
  setLanguage(id: string): void;

  // history
  setHistoryFilter(f: 'all' | 'standard' | 'bulk'): void;

  // bulk
  toggleVehicleMode(): void;
  setBulkStatus(s: RiderState['bulkBatchStatus']): void;
  setBulkReturn(r: BulkReturn): void;
  toggleBulkBag(bag: string): void;
  startBulkDelivery(): void;
  bulkPhaseAdvance(): void;
  toggleBulkPhoto(): void;
  confirmBulkDelivery(): void;
  setBulkPhase(p: RiderState['bulkStopPhase']): void;
  openStopDetail(idx: number, ret: BulkReturn): void;
  setBulkSearch(v: string): void;
  setBulkFilter(f: RiderState['bulkFilter']): void;
  openException(target: number): void;
  closeException(): void;
  setExceptionReason(id: BulkExceptionReasonId): void;
  setExceptionNote(v: string): void;
  confirmException(): void;
  resetBulkBatch(): void;
}

interface RiderContextValue {
  state: RiderState;
  actions: RiderActions;
  /** map of index -> TextInput ref for the OTP boxes (focus management) */
  otpRefs: React.MutableRefObject<Record<number, unknown>>;
}

const RiderContext = createContext<RiderContextValue | null>(null);

export function RiderProvider({children}: {children: React.ReactNode}) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const otpRefs = useRef<Record<number, unknown>>({});
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const later = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(fn, ms);
    timers.current.push(id);
  }, []);

  React.useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
    },
    [],
  );

  const actions = useMemo<RiderActions>(() => {
    const p = (patch: Partial<RiderState>) => dispatch({type: 'PATCH', patch});
    return {
      patch: p,

      setAuthIntent: i => p({authIntent: i, loginNotFound: false}),
      toggleAuthIntent: () =>
        p({
          authIntent: state.authIntent === 'signup' ? 'login' : 'signup',
          loginNotFound: false,
        }),
      setLoginMethod: m => p({loginMethod: m}),
      setPhone: v => p({phone: v.replace(/\D/g, '').slice(0, 10)}),
      setEmail: v => p({email: v}),
      setOtp: v => p({otp: v.replace(/\D/g, '').slice(0, 4), otpError: ''}),
      setOtpDigit: (index, digit) =>
        dispatch({type: 'SET_OTP_DIGIT', index, digit}),
      resetOtp: () => p({otp: '', otpError: ''}),
      verifyOtp: () => dispatch({type: 'VERIFY_OTP'}),

      goOffline: () => dispatch({type: 'TOGGLE_ONLINE_OFF'}),
      openShiftSheet: () =>
        p({shiftSheetOpen: true, pickedShiftId: state.activeShiftId || 's1'}),
      closeShiftSheet: () => p({shiftSheetOpen: false}),
      pickShift: id => p({pickedShiftId: id}),
      startShift: () => dispatch({type: 'START_SHIFT'}),
      toggleBooked: id => dispatch({type: 'TOGGLE_BOOKED', id}),

      acceptOrder: orderId => dispatch({type: 'ACCEPT_ORDER', orderId}),
      setFlow: f => p({flowScreen: f}),
      toggleItem: index => dispatch({type: 'TOGGLE_ITEM', index}),
      togglePhoto: () => p({photoTaken: !state.photoTaken}),
      finishFlow: () => dispatch({type: 'FINISH_FLOW'}),

      setObName: v => p({obName: v}),
      setObEmail: v => p({obEmail: v}),
      setObVehicle: id => p({obVehicle: id}),
      setObVehicleNo: v => p({obVehicleNo: v.toUpperCase()}),
      setObHub: id => p({obHub: id}),
      toggleObDoc: code => dispatch({type: 'TOGGLE_OB_DOC', code}),
      toggleObKit: id => dispatch({type: 'TOGGLE_OB_KIT', id}),
      playVideo: () => p({obVideo: true}),
      enableLocation: () => {
        p({locStage: 'locating'});
        later(() => p({locStage: 'ready'}), 1100);
      },
      submitOnboard: () => p({accountStatus: 'pending'}),
      approveAccount: () => p({accountStatus: 'approved'}),
      resubmitDocs: () => dispatch({type: 'RESUBMIT_DOCS'}),
      enterApp: () => dispatch({type: 'ENTER_APP'}),
      logout: () => dispatch({type: 'LOGOUT'}),

      setPrev: pv => p({prev: pv}),

      openDeposit: () =>
        p({depositStage: 'form', depositAmt: '', depositError: ''}),
      closeDeposit: () => p({depositStage: null, depositError: ''}),
      setDepositAmt: v =>
        p({depositAmt: v.replace(/\D/g, '').slice(0, 5), depositError: ''}),
      depositAll: () =>
        p({depositAmt: String(state.floatingCash), depositError: ''}),
      setPayMethod: m => p({payMethod: m}),
      confirmDeposit: () => dispatch({type: 'CONFIRM_DEPOSIT'}),

      setContactVia: v => p({contactVia: v}),
      setChatInput: v => p({chatInput: v}),
      sendChat: () => {
        if (!state.chatInput.trim()) {
          return;
        }
        dispatch({type: 'SEND_CHAT'});
        later(
          () => dispatch({type: 'RECEIVE_CHAT', text: SUPPORT_CANNED_REPLY}),
          900,
        );
      },

      openCancel: () =>
        p({cancelStage: 'form', cancelReason: null, cancelNote: ''}),
      closeCancel: () => p({cancelStage: null}),
      setCancelReason: id => p({cancelReason: id}),
      setCancelNote: v => p({cancelNote: v}),
      confirmCancel: () => dispatch({type: 'CONFIRM_CANCEL'}),
      finishCancel: () => dispatch({type: 'FINISH_CANCEL'}),

      toggleSetting: id => dispatch({type: 'TOGGLE_SETTING', id}),
      openLang: () => p({langOpen: true}),
      closeLang: () => p({langOpen: false}),
      setLanguage: id => p({language: id, langOpen: false}),

      setHistoryFilter: f => p({historyFilter: f}),

      toggleVehicleMode: () => dispatch({type: 'TOGGLE_VEHICLE_MODE'}),
      setBulkStatus: st => p({bulkBatchStatus: st}),
      setBulkReturn: r => p({bulkReturnTo: r}),
      toggleBulkBag: bag => dispatch({type: 'TOGGLE_BULK_BAG', bag}),
      startBulkDelivery: () => dispatch({type: 'START_BULK_DELIVERY'}),
      bulkPhaseAdvance: () => dispatch({type: 'BULK_PHASE_ADVANCE'}),
      toggleBulkPhoto: () => p({bulkPhotoTaken: !state.bulkPhotoTaken}),
      confirmBulkDelivery: () => dispatch({type: 'CONFIRM_BULK_DELIVERY'}),
      setBulkPhase: ph => p({bulkStopPhase: ph}),
      openStopDetail: (idx, ret) => p({bulkDetailIdx: idx, bulkReturnTo: ret}),
      setBulkSearch: v => p({bulkSearch: v}),
      setBulkFilter: f => p({bulkFilter: f}),
      openException: target =>
        p({
          bulkExceptionOpen: true,
          bulkExceptionTarget: target,
          bulkExceptionReason: null,
          bulkExceptionNote: '',
        }),
      closeException: () => p({bulkExceptionOpen: false}),
      setExceptionReason: id => p({bulkExceptionReason: id}),
      setExceptionNote: v => p({bulkExceptionNote: v}),
      confirmException: () => dispatch({type: 'CONFIRM_BULK_EXCEPTION'}),
      resetBulkBatch: () => dispatch({type: 'RESET_BULK_BATCH'}),
    };
  }, [state, later]);

  const value = useMemo<RiderContextValue>(
    () => ({state, actions, otpRefs}),
    [state, actions],
  );

  return (
    <RiderContext.Provider value={value}>{children}</RiderContext.Provider>
  );
}

export function useRider(): RiderContextValue {
  const ctx = useContext(RiderContext);
  if (!ctx) {
    throw new Error('useRider must be used within <RiderProvider>');
  }
  return ctx;
}
