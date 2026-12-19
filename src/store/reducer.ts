import type {OrderFlowState, RiderState} from './state';
import {initialState} from './state';
import {toggleVehicleType} from '../constants/vehicles';
import {getAppConfig} from '../config/appConfig';
import type {IncomingOrderPayload} from '../types';

export type Action =
  | {type: 'PATCH'; patch: Partial<RiderState>}
  | {type: 'SET_OTP_DIGIT'; index: number; digit: string}
  | {type: 'ACCEPT_ORDER'; orderId: string}
  | {type: 'TOGGLE_ITEM'; index: number}
  | {type: 'TOGGLE_BOOKED'; id: string}
  | {type: 'TOGGLE_SETTING'; id: 'push' | 'location' | 'sound'}
  | {type: 'TOGGLE_OB_DOC'; code: string}
  | {type: 'TOGGLE_OB_KIT'; id: string}
  | {type: 'CONFIRM_DEPOSIT'; ref: string; amount: number; methodName: string}
  | {type: 'SEND_CHAT'}
  | {type: 'RECEIVE_CHAT'; text: string}
  | {type: 'CONFIRM_CANCEL'}
  | {type: 'FINISH_CANCEL'}
  | {type: 'FINISH_FLOW'}
  | {type: 'LOGOUT'}
  | {type: 'ENTER_APP'}
  | {type: 'TOGGLE_ONLINE_ON'}
  | {type: 'TOGGLE_ONLINE_OFF'}
  | {type: 'SET_BREAK'; onBreak: boolean}
  | {type: 'START_SHIFT'}
  | {type: 'TOGGLE_BULK_BAG'; bag: string}
  | {type: 'START_BULK_DELIVERY'}
  | {type: 'BULK_PHASE_ADVANCE'}
  | {type: 'CONFIRM_BULK_DELIVERY'}
  | {type: 'CONFIRM_BULK_EXCEPTION'}
  | {type: 'RESET_BULK_BATCH'}
  | {type: 'TOGGLE_VEHICLE_MODE'}
  | {type: 'RESUBMIT_DOCS'}
  | {type: 'SHOW_INCOMING_ORDER'; payload: IncomingOrderPayload}
  | {type: 'DISMISS_INCOMING_ORDER'}
  | {type: 'DISMISS_INCOMING_ORDER_BY_ID'; orderId: string}
  | {type: 'ORDER_REMOTE_CANCELLED'; orderId: string}
  | {type: 'SWITCH_ACTIVE_ORDER'; orderId: string};

const clearedFlow = {
  activeId: null as null,
  flowScreen: null as null,
  checked: {} as Record<number, boolean>,
  photoTaken: false,
  bagItems: [] as import('../types').OrderItem[],
  cancelStage: null as null,
  cancelReason: null as null,
  cancelNote: '',
};

/** A brand-new flow for an order the rider has just accepted. */
const freshFlow: OrderFlowState = {
  flowScreen: 'accept',
  checked: {},
  photoTaken: false,
  bagItems: [],
  cancelStage: null,
  cancelReason: null,
  cancelNote: '',
};

/** Lifts the live top-level flow fields out of state so they can be stored. */
function snapshotFlow(state: RiderState): OrderFlowState {
  return {
    flowScreen: state.flowScreen,
    checked: state.checked,
    photoTaken: state.photoTaken,
    bagItems: state.bagItems,
    cancelStage: state.cancelStage,
    cancelReason: state.cancelReason,
    cancelNote: state.cancelNote,
  };
}

/**
 * Parks the active order's progress in `flowByOrder` so it survives a switch.
 * No-op when there is no active order.
 */
function parkActiveFlow(state: RiderState): Record<string, OrderFlowState> {
  if (!state.activeId) {
    return state.flowByOrder;
  }
  return {...state.flowByOrder, [state.activeId]: snapshotFlow(state)};
}

/**
 * Finishes or cancels the active order: forgets its saved flow and, if the
 * rider still holds other accepted orders, moves them onto the next one rather
 * than dropping them to an empty screen.
 */
function closeActiveOrder(state: RiderState): RiderState {
  const rest = {...state.flowByOrder};
  if (state.activeId) {
    delete rest[state.activeId];
  }
  const nextId = Object.keys(rest)[0];
  if (!nextId) {
    return {...state, ...clearedFlow, flowByOrder: {}};
  }
  return {
    ...state,
    flowByOrder: rest,
    activeId: nextId,
    ...rest[nextId],
  };
}

/** Makes `orderId` the working order, restoring its saved progress. */
function activateOrder(state: RiderState, orderId: string, flow?: OrderFlowState): RiderState {
  const parked = parkActiveFlow(state);
  const next = flow ?? parked[orderId] ?? freshFlow;
  return {
    ...state,
    // Mark the claimed row so Available → My Orders flips immediately without
    // waiting for the next assignorders poll (first-accept-wins UX).
    orders: state.orders.map(o =>
      o.id === orderId
        ? {...o, assignedToMe: true, riderStage: o.riderStage === 'picked_up' || o.riderStage === 'at_store' ? o.riderStage : 'accepted'}
        : o,
    ),
    flowByOrder: {...parked, [orderId]: next},
    activeId: orderId,
    ...next,
  };
}

export function reducer(state: RiderState, action: Action): RiderState {
  switch (action.type) {
    case 'PATCH':
      return {...state, ...action.patch};

    case 'SET_OTP_DIGIT': {
      const chars = state.otp.split('');
      chars[action.index] = action.digit;
      return {
        ...state,
        otp: chars.join('').slice(0, getAppConfig().otpLength),
        otpError: '',
      };
    }

    // Accepting a second order must not discard the first one's progress.
    case 'ACCEPT_ORDER':
      return activateOrder(state, action.orderId, freshFlow);

    case 'SWITCH_ACTIVE_ORDER':
      if (state.activeId === action.orderId) {
        return state;
      }
      return activateOrder(state, action.orderId);

    case 'TOGGLE_ITEM':
      return {
        ...state,
        checked: {
          ...state.checked,
          [action.index]: !state.checked[action.index],
        },
      };

    case 'TOGGLE_BOOKED': {
      const currently =
        state.booked[action.id] !== undefined
          ? state.booked[action.id]
          : (state.shifts.find(sl => sl.id === action.id)?.booked ?? false);
      return {
        ...state,
        booked: {...state.booked, [action.id]: !currently},
        shifts: state.shifts.map(sl =>
          sl.id === action.id ? {...sl, booked: !currently} : sl,
        ),
      };
    }

    case 'TOGGLE_SETTING':
      return {
        ...state,
        toggles: {...state.toggles, [action.id]: !state.toggles[action.id]},
      };

    case 'TOGGLE_OB_DOC':
      return {
        ...state,
        obDocs: {...state.obDocs, [action.code]: !state.obDocs[action.code]},
      };

    case 'TOGGLE_OB_KIT':
      return {
        ...state,
        obKit: {...state.obKit, [action.id]: !state.obKit[action.id]},
      };

    case 'CONFIRM_DEPOSIT': {
      const amt = action.amount;
      return {
        ...state,
        floatingCash: Math.max(0, state.floatingCash - amt),
        depositedAmt: amt,
        depositRef: action.ref,
        depositMethodName: action.methodName,
        depositStage: 'done',
        depositError: '',
        extraTxns: [
          {
            label: `Deposit via ${action.methodName} · ${action.ref}`,
            amt: `−₹${amt.toLocaleString('en-IN')}`,
            pos: false,
            time: 'Just now',
          },
          ...state.extraTxns,
        ],
      };
    }

    case 'SEND_CHAT': {
      const t = state.chatInput.trim();
      if (!t) {
        return state;
      }
      return {
        ...state,
        chat: [...state.chat, {me: true, text: t}],
        chatInput: '',
      };
    }

    case 'RECEIVE_CHAT':
      return {...state, chat: [...state.chat, {me: false, text: action.text}]};

    case 'CONFIRM_CANCEL': {
      const valid =
        !!state.cancelReason &&
        (state.cancelReason !== 'other' || state.cancelNote.trim().length > 0);
      return valid ? {...state, cancelStage: 'done'} : state;
    }

    case 'FINISH_CANCEL':
      return closeActiveOrder(state);

    case 'FINISH_FLOW':
      return closeActiveOrder(state);

    case 'LOGOUT':
      return {
        ...initialState,
        sessionReady: true,
        isAuthenticated: false,
      };

    case 'ENTER_APP':
      return {
        ...state,
        onboarded: true,
        accountStatus: 'approved',
        epName: state.obName || state.epName,
        epEmail: state.obEmail || state.epEmail,
        epVehicle: state.obVehicleNo || state.epVehicle,
        vehicleType: (state.obVehicle as typeof state.vehicleType) || state.vehicleType,
      };

    case 'TOGGLE_ONLINE_ON':
      return {...state, isOnline: true, isOnBreak: false};

    case 'TOGGLE_ONLINE_OFF':
      return {...state, isOnline: false, isOnBreak: false, activeShiftId: null};

    case 'SET_BREAK':
      if (!state.isOnline) {return state;}
      return {...state, isOnBreak: action.onBreak};

    case 'START_SHIFT':
      return state.pickedShiftId
        ? {
            ...state,
            isOnline: true,
            activeShiftId: state.pickedShiftId,
            shiftSheetOpen: false,
          }
        : state;

    case 'TOGGLE_BULK_BAG':
      return {
        ...state,
        bulkLoaded: {
          ...state.bulkLoaded,
          [action.bag]: !state.bulkLoaded[action.bag],
        },
      };

    case 'START_BULK_DELIVERY': {
      const orders = state.bulkOrders;
      const allLoaded =
        orders.length > 0 &&
        orders.filter(o => state.bulkLoaded[o.bag]).length === orders.length;
      return allLoaded
        ? {...state, bulkBatchStatus: 'dispatched', bulkStopPhase: 'toNav'}
        : state;
    }

    case 'BULK_PHASE_ADVANCE':
      if (state.bulkStopPhase === 'toNav') {
        return {...state, bulkStopPhase: 'navigating'};
      }
      if (state.bulkStopPhase === 'navigating') {
        return {...state, bulkStopPhase: 'arrived'};
      }
      return state;

    case 'CONFIRM_BULK_DELIVERY': {
      const total = state.bulkOrders.length;
      const currentIdx = state.bulkOrders.findIndex(
        (_, i) => !state.bulkStatuses[i],
      );
      if (!state.bulkPhotoTaken || currentIdx === -1) {
        return state;
      }
      const nextStatuses = {
        ...state.bulkStatuses,
        [currentIdx]: 'delivered' as const,
      };
      const nextDone = Object.keys(nextStatuses).length === total;
      return {
        ...state,
        bulkStatuses: nextStatuses,
        bulkStopPhase: 'toNav',
        bulkPhotoTaken: false,
        bulkBatchStatus: nextDone ? 'completed' : state.bulkBatchStatus,
      };
    }

    case 'CONFIRM_BULK_EXCEPTION': {
      const valid =
        !!state.bulkExceptionReason &&
        (state.bulkExceptionReason !== 'other' ||
          state.bulkExceptionNote.trim().length > 0);
      if (!valid || state.bulkExceptionTarget == null) {
        return state;
      }
      const nextStatuses = {
        ...state.bulkStatuses,
        [state.bulkExceptionTarget]: 'failed' as const,
      };
      const nextDone =
        Object.keys(nextStatuses).length === state.bulkOrders.length;
      return {
        ...state,
        bulkStatuses: nextStatuses,
        bulkExceptionOpen: false,
        bulkStopPhase: 'toNav',
        bulkBatchStatus: nextDone ? 'completed' : state.bulkBatchStatus,
      };
    }

    case 'RESET_BULK_BATCH':
      return {
        ...state,
        bulkBatchStatus: 'assigned',
        bulkStatuses: {},
        bulkLoaded: {},
        bulkStopPhase: 'toNav',
        bulkSummary: initialState.bulkSummary,
      };

    case 'TOGGLE_VEHICLE_MODE': {
      const next = toggleVehicleType(state.vehicleType);
      return {
        ...state,
        vehicleType: next,
        orders: [],
        ordersLoading: true,
        ordersError: '',
        bulkBatchId: '',
        bulkOrders: [],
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
      };
    }

    case 'RESUBMIT_DOCS':
      return {...state, accountStatus: 'none', obDocs: {}};

    case 'SHOW_INCOMING_ORDER': {
      const payload = action.payload;
      if (state.seenOrderIds.includes(payload.orderId)) {
        return state;
      }
      const seen = [...state.seenOrderIds, payload.orderId].slice(-50);
      if (state.incomingOrder !== null) {
        return {
          ...state,
          seenOrderIds: seen,
          incomingOrderQueue: [...state.incomingOrderQueue, payload],
        };
      }
      return {
        ...state,
        seenOrderIds: seen,
        incomingOrder: payload,
      };
    }

    case 'DISMISS_INCOMING_ORDER': {
      const [next, ...rest] = state.incomingOrderQueue;
      return {
        ...state,
        incomingOrder: next ?? null,
        incomingOrderQueue: rest,
      };
    }

    /**
     * Removes one specific offer, leaving the rest of the stack untouched.
     * The offers screen shows every pending order at once, so accepting or
     * rejecting a card must not disturb the others — unlike
     * DISMISS_INCOMING_ORDER, which advances a one-at-a-time queue.
     */
    case 'DISMISS_INCOMING_ORDER_BY_ID': {
      const {orderId} = action;
      if (state.incomingOrder?.orderId === orderId) {
        const [next, ...rest] = state.incomingOrderQueue;
        return {
          ...state,
          incomingOrder: next ?? null,
          incomingOrderQueue: rest,
        };
      }
      const queue = state.incomingOrderQueue.filter(o => o.orderId !== orderId);
      if (queue.length === state.incomingOrderQueue.length) {
        return state;
      }
      return {...state, incomingOrderQueue: queue};
    }

    /**
     * XAPP-01: customer (or ops) cancelled an order assigned to this rider.
     * Drop the offer card, clear active/parked flow for that id, and prune lists.
     */
    case 'ORDER_REMOTE_CANCELLED': {
      const {orderId} = action;
      if (!orderId) {
        return state;
      }
      let next = reducer(state, {type: 'DISMISS_INCOMING_ORDER_BY_ID', orderId});
      const rest = {...next.flowByOrder};
      delete rest[orderId];
      const orders = next.orders.filter(o => o.id !== orderId);
      if (next.activeId === orderId) {
        next = {
          ...next,
          flowByOrder: rest,
          orders,
          ...clearedFlow,
        };
        const nextId = Object.keys(rest)[0];
        if (nextId) {
          return {
            ...next,
            flowByOrder: rest,
            activeId: nextId,
            ...rest[nextId],
          };
        }
        return next;
      }
      return {...next, flowByOrder: rest, orders};
    }

    default:
      return state;
  }
}
