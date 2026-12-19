/**
 * App Store / Play Store review account.
 *
 * One fixed mobile number and OTP open a session served entirely from this file.
 * The session token is a local marker, not a credential: it is never sent to the
 * backend, and no real order, customer, or payment is reachable from it. Every
 * other number uses the live OTP flow unchanged.
 *
 * The number and OTP match `app-review.identity.ts` in selorg-service.
 */
import {CANCEL_REASONS, BULK_EXCEPTION_REASONS, DOC_LIST, SLOTS} from '../mock';
import type {ApiResult} from '../services/api/client';
import type {
  ChatMessageDto,
  HistoryOrderDto,
  OrderDetailDto,
  OrderListItemDto,
  RiderProfileDto,
  SupportTicketDto,
} from '../types/api';

export const REVIEW_DEMO_PHONE = '8667769602';
export const REVIEW_DEMO_OTP = '8667';
const REVIEW_DEMO_TOKEN = 'review-demo-local-session';

/** 24 hex characters, the shape the proof-photo screen accepts. */
const DEMO_PHOTO_ID = 'de0000000000000000000001';

const HUB = {
  id: 'DS-Adyar-01',
  name: 'Adyar Darkstore',
  address: 'Lattice Bridge Road, Adyar, Chennai',
  latitude: 13.0067,
  longitude: 80.2206,
};

type Stage =
  | 'offered'
  | 'accepted'
  | 'at_store'
  | 'picked_up'
  | 'delivered'
  | 'cancelled';

interface DemoOrder {
  id: string;
  num: string;
  payout: number;
  bay: string;
  deliver: string;
  latitude: number;
  longitude: number;
  distanceKm: number;
  etaMinutes: number;
  priority: boolean;
  customer: string;
  note?: string;
  items: Array<{name: string; qty: string}>;
  stage: Stage;
  acceptedAt: string | null;
}

interface OrderMessage {
  messageId: string;
  orderId: string;
  senderType: 'rider';
  senderId: string;
  body: string;
  createdAt: string;
}

function seedOrders(): DemoOrder[] {
  const base = {stage: 'offered' as Stage, acceptedAt: null};
  return [
    {
      ...base,
      id: 'review-order-1',
      num: 'DEMO-1001',
      payout: 52,
      bay: 'Bay 3 · Rack B',
      deliver: '14, 2nd Main Road, Gandhi Nagar, Adyar, Chennai',
      latitude: 13.0069,
      longitude: 80.2548,
      distanceKm: 2.8,
      etaMinutes: 11,
      priority: true,
      customer: 'Demo Customer 1',
      note: 'Please ring the bell once.',
      items: [
        {name: 'Organic Spinach 200g', qty: '1'},
        {name: 'Farm Fresh Eggs (6)', qty: '1'},
        {name: 'Brown Bread', qty: '2'},
      ],
    },
    {
      ...base,
      id: 'review-order-2',
      num: 'DEMO-1002',
      payout: 48,
      bay: 'Bay 1 · Rack A',
      deliver: '88, Lattice Bridge Road, Adyar, Chennai',
      latitude: 13.0064,
      longitude: 80.2572,
      distanceKm: 2.5,
      etaMinutes: 10,
      priority: false,
      customer: 'Demo Customer 2',
      items: [
        {name: 'Cold Pressed Coconut Oil 500ml', qty: '1'},
        {name: 'Bananas 1kg', qty: '1'},
      ],
    },
    {
      ...base,
      id: 'review-order-3',
      num: 'DEMO-1003',
      payout: 55,
      bay: 'Bay 2 · Rack C',
      deliver: '6, Besant Avenue, Adyar, Chennai',
      latitude: 13.0058,
      longitude: 80.2591,
      distanceKm: 3.1,
      etaMinutes: 13,
      priority: false,
      customer: 'Demo Customer 3',
      items: [
        {name: 'Tomatoes 500g', qty: '2'},
        {name: 'Curd 400g', qty: '1'},
        {name: 'Basmati Rice 1kg', qty: '1'},
      ],
    },
  ];
}

function seedProfile(): RiderProfileDto {
  return {
    id: 'review-demo-rider',
    uniqueId: 'DEMO-RIDER',
    name: 'App Review Rider',
    email: null,
    phone: REVIEW_DEMO_PHONE,
    photoUrl: null,
    status: 'ACTIVE',
    vehicle: {type: 'bike', registrationNumber: 'TN01AB1234', label: 'Motorbike'},
    deliveryMode: 'standard',
    hub: {id: HUB.id, name: HUB.name},
    stats: {totalTrips: 0, onTimePercent: 100, rating: 5},
    floatCash: 0,
    kycVerified: true,
  };
}

function freshState() {
  return {
    orders: seedOrders(),
    profile: seedProfile(),
    isOnline: false,
    onBreak: false,
    prefs: {
      pushNotifications: true,
      locationSharing: true,
      orderSoundAlerts: true,
      language: 'en',
    },
    history: [] as HistoryOrderDto[],
    orderChat: [] as OrderMessage[],
    supportChat: [] as ChatMessageDto[],
    tickets: [] as SupportTicketDto[],
    notificationRead: false,
    bank: {
      id: 'review-bank-1',
      accountHolderName: 'App Review Rider',
      bankName: 'Demo Bank',
      accountNumberMasked: '•••• 0000',
      ifscCode: 'DEMO0000001',
      isPrimary: true,
      verificationStatus: 'verified',
    },
    seq: 0,
    hubRequest: null as null | {
      status: 'pending' | 'rejected';
      toHubKey: string;
      toHubName: string;
      reason: string;
      requestedAt: string;
      decisionNote: string | null;
    },
  };
}

let demo = freshState();

function ok(data: unknown): ApiResult<unknown> {
  return {ok: true, data, status: 200, pagination: null};
}

function fail(status: number, error: string, appCode?: string): ApiResult<unknown> {
  return {ok: false, data: null, error, status, appCode};
}

const NOT_IN_DEMO = 'This is not available in the demo account.';

const isHeld = (o: DemoOrder) =>
  o.stage === 'accepted' || o.stage === 'at_store' || o.stage === 'picked_up';

function listItem(o: DemoOrder): OrderListItemDto {
  return {
    id: o.id,
    num: o.num,
    raw: o.num.replace(/\D/g, ''),
    payout: o.payout,
    pickup: HUB.name,
    bay: o.bay,
    deliver: o.deliver,
    distanceKm: o.distanceKm,
    distance: `${o.distanceKm} km`,
    pickupLatitude: HUB.latitude,
    pickupLongitude: HUB.longitude,
    deliverLatitude: o.latitude,
    deliverLongitude: o.longitude,
    etaMinutes: o.etaMinutes,
    time: `${o.etaMinutes} min`,
    items: o.items.length,
    priority: o.priority,
    paymentMode: 'prepaid',
    assignedToMe: isHeld(o),
    riderStage: o.stage,
    // Relative to now so an open offer never ages out during a long review.
    placedAt: new Date(Date.now() - 4 * 60_000).toISOString(),
    acceptedAt: o.acceptedAt,
    deliveryNote: o.note ?? null,
  };
}

function orderDetail(o: DemoOrder): OrderDetailDto {
  return {
    ...listItem(o),
    status: o.stage,
    deliveryNote: o.note,
    itemsList: o.items,
    customer: {name: o.customer},
    pickup: {
      name: HUB.name,
      address: HUB.address,
      latitude: HUB.latitude,
      longitude: HUB.longitude,
    },
    delivery: {
      address: o.deliver,
      latitude: o.latitude,
      longitude: o.longitude,
      note: o.note,
    },
  };
}

const earned = () => demo.history.reduce((sum, h) => sum + h.payout, 0);

function handleOrder(
  orderId: string,
  action: string,
  method: string,
  body: Record<string, unknown>,
): ApiResult<unknown> {
  const order = demo.orders.find(o => o.id === orderId);
  if (!order) {
    return fail(404, 'Order not found.');
  }
  const now = new Date().toISOString();

  if (!action) {
    return ok(orderDetail(order));
  }
  if (action === 'status' && method === 'PUT') {
    const next = String(body.status || '');
    const from: Record<string, Stage[]> = {
      accepted: ['offered'],
      at_store: ['accepted', 'at_store'],
      picked_up: ['accepted', 'at_store', 'picked_up'],
      cancelled: ['accepted', 'at_store', 'picked_up'],
    };
    if (!from[next]?.includes(order.stage)) {
      return fail(409, 'This action conflicts with the current state.');
    }
    order.stage = next as Stage;
    if (next === 'accepted') {
      order.acceptedAt = now;
    }
    return ok({id: order.id, status: next, riderStage: next, updatedAt: now});
  }
  if (action === 'proof-photo' && method === 'POST') {
    return ok({photoId: DEMO_PHOTO_ID, orderId: order.id, uploadedAt: now});
  }
  if (action === 'complete' && method === 'POST') {
    if (order.stage !== 'picked_up') {
      return fail(409, 'Collect the order before completing it.');
    }
    if (!body.photoId) {
      return fail(400, 'Take a photo of the package before confirming.');
    }
    order.stage = 'delivered';
    demo.history.unshift({
      id: order.id,
      num: order.num,
      deliveredAt: now,
      time: new Date().toLocaleTimeString('en-IN', {
        hour: 'numeric',
        minute: '2-digit',
      }),
      addr: order.deliver,
      items: order.items.length,
      dist: `${order.distanceKm} km`,
      distanceKm: order.distanceKm,
      payout: order.payout,
      type: 'standard',
      status: 'delivered',
    });
    return ok({
      orderId: order.id,
      completed: true,
      deliveredAt: now,
      summary: {
        payout: order.payout,
        tripMinutes: order.etaMinutes,
        distanceKm: order.distanceKm,
        tripsToday: demo.history.length,
      },
      paymentStatus: 'paid',
    });
  }
  if (action === 'chat') {
    if (method === 'POST') {
      const message: OrderMessage = {
        messageId: `review-msg-${++demo.seq}`,
        orderId: order.id,
        senderType: 'rider',
        senderId: demo.profile.id,
        body: String(body.body || ''),
        createdAt: now,
      };
      demo.orderChat.push(message);
      return ok(message);
    }
    return ok(demo.orderChat.filter(m => m.orderId === order.id));
  }
  return fail(501, NOT_IN_DEMO, 'DEMO_UNAVAILABLE');
}

function handleSession(
  path: string,
  method: string,
  body: Record<string, unknown>,
): ApiResult<unknown> {
  const [route, query = ''] = path.split('?');
  const now = new Date().toISOString();
  const total = earned();

  const order = route.match(/^\/picker\/shared-orders\/(review-order-\d+)(?:\/([\w-]+))?$/);
  if (order) {
    return handleOrder(order[1], order[2] || '', method, body);
  }

  switch (`${method} ${route}`) {
    case 'POST /picker/auth/logout':
      demo = freshState();
      return ok({loggedOut: true});
    case 'POST /picker/auth/refresh':
      return ok({token: REVIEW_DEMO_TOKEN});

    case 'GET /picker/shared-orders/assignorders': {
      const showOffers =
        demo.isOnline && !demo.onBreak && !query.includes('scope=mine');
      const orders = demo.orders
        .filter(o => isHeld(o) || (showOffers && o.stage === 'offered'))
        .map(listItem);
      return ok({orders, total: orders.length});
    }
    case 'GET /picker/shared-orders/completed':
      return ok({orders: query.includes('type=bulk') ? [] : demo.history});

    case 'POST /picker/shifts/go-online':
      demo.isOnline = true;
      demo.onBreak = false;
      return ok({isOnline: true, mode: 'standard'});
    case 'POST /picker/shifts/go-offline':
      demo.isOnline = false;
      demo.onBreak = false;
      return ok({isOnline: false});
    case 'POST /picker/shifts/break/start':
      demo.onBreak = true;
      return ok({onBreak: true});
    case 'POST /picker/shifts/break/end':
      demo.onBreak = false;
      return ok({onBreak: false});
    case 'GET /picker/shifts/break':
      return ok({onBreak: demo.onBreak});
    case 'GET /picker/shifts/available':
      return ok(
        SLOTS.map(s => ({
          id: s.id,
          label: s.label,
          timeDisplay: s.time,
          payDisplay: s.pay,
          booked: s.booked,
        })),
      );
    case 'GET /picker/shifts/my':
      return ok([]);

    case 'GET /picker/dashboard/today':
      return ok({
        date: now.slice(0, 10),
        codCollected: 0,
        ordersDelivered: demo.history.length,
        onlineHours: 0,
        slotsCompleted: 0,
        earnings: total,
        earningsPerHour: 0,
        distanceKmToday: demo.history.reduce((s, h) => s + (h.distanceKm ?? 0), 0),
        acceptanceRate: 100,
        availableOrdersCount: demo.orders.filter(o => o.stage === 'offered').length,
        activeOrderId: demo.orders.find(isHeld)?.id ?? null,
        activeBatchId: null,
        isOnline: demo.isOnline,
        activeShift: null,
      });
    case 'GET /picker/incentives/today':
      return ok({hasIncentive: false});

    case 'GET /picker/wallet':
      return ok({
        availableBalance: total,
        pendingBalance: 0,
        reservedBalance: 0,
        totalEarnings: total,
        currency: 'INR',
      });
    case 'GET /picker/wallet/transactions':
      return ok(
        demo.history.map(h => ({
          id: `txn-${h.id}`,
          type: 'credit',
          amount: h.payout,
          description: `Delivery ${h.num}`,
          status: 'completed',
          createdAt: h.deliveredAt,
          currency: 'INR',
        })),
      );
    case 'GET /picker/wallet/earnings-breakdown':
      return ok({
        total,
        totalDisplay: `₹${total}`,
        deliveries: demo.history.length,
        onlineHours: 0,
        breakdown: [{key: 'delivery', label: 'Delivery earnings', amount: total}],
        nextPayout: {amount: total, scheduleDisplay: 'Weekly payout'},
      });
    case 'GET /picker/wallet/history':
      return ok({
        history: demo.history.length
          ? [
              {
                date: now.slice(0, 10),
                day: 'Today',
                orders: demo.history.length,
                hours: '0h',
                amountValue: total,
              },
            ]
          : [],
      });
    case 'GET /picker/wallet/earnings-dashboard':
      return ok({
        todayEarnings: total,
        weeklyEarnings: total,
        totalDeliveryEarnings: total,
        totalTips: 0,
        totalEarnings: total,
        availableBalance: total,
        pendingEarnings: 0,
        reservedBalance: 0,
        withdrawals: [],
        payouts: [],
        transactions: demo.history.map(h => ({
          id: `txn-${h.id}`,
          type: 'credit',
          category: 'delivery',
          amount: h.payout,
          status: 'completed',
          description: `Delivery ${h.num}`,
          createdAt: h.deliveredAt,
        })),
      });

    case 'GET /picker/cash/summary':
      return ok({
        cashInHand: 0,
        cashInHandDisplay: '₹0',
        depositLimit: 2000,
        limitExceeded: false,
        collectedToday: 0,
        depositedToday: 0,
        pendingDeposits: 0,
        canGoOffline: true,
      });
    case 'GET /picker/cash/transactions':
      return ok({transactions: []});

    case 'GET /picker/profile':
      return ok({
        ...demo.profile,
        stats: {...demo.profile.stats, totalTrips: demo.history.length},
      });
    case 'PUT /picker/profile':
      if (typeof body.name === 'string') {
        demo.profile.name = body.name;
      }
      if (typeof body.email === 'string') {
        demo.profile.email = body.email;
      }
      if (body.vehicleType || body.vehicleRegistrationNumber) {
        demo.profile.vehicle = {
          type: String(body.vehicleType || demo.profile.vehicle?.type),
          registrationNumber: String(
            body.vehicleRegistrationNumber ||
              demo.profile.vehicle?.registrationNumber,
          ),
        };
      }
      return ok({...demo.profile});
    case 'GET /picker/hub-change':
      return ok({
        current: {id: HUB.id, name: HUB.name, address: HUB.address},
        locked: true,
        request: demo.hubRequest,
        notice: null,
      });
    case 'POST /picker/hub-change': {
      const hubId = String(body.hubId || '');
      const reason = String(body.reason || '').trim();
      if (reason.length < 5) {
        return fail(400, 'Tell us why you want to move, in at least 5 characters.');
      }
      if (!hubId || hubId === HUB.id) {
        return fail(400, 'Choose a different hub.');
      }
      demo.hubRequest = {
        status: 'pending',
        toHubKey: hubId,
        toHubName: hubId === 'DS-TNagar-01' ? 'T. Nagar Darkstore' : hubId,
        reason,
        requestedAt: now,
        decisionNote: null,
      };
      return ok({
        current: {id: HUB.id, name: HUB.name, address: HUB.address},
        locked: true,
        request: demo.hubRequest,
        notice: null,
      });
    }
    case 'POST /picker/hub-change/acknowledge':
      return ok({
        current: {id: HUB.id, name: HUB.name, address: HUB.address},
        locked: true,
        request: demo.hubRequest,
        notice: null,
      });
    case 'GET /picker/work-locations':
      return ok([
        {
          id: HUB.id,
          name: HUB.name,
          address: HUB.address,
          coordinates: {latitude: HUB.latitude, longitude: HUB.longitude},
          isActive: true,
        },
        {
          id: 'DS-TNagar-01',
          name: 'T. Nagar Darkstore',
          address: 'Usman Road, T. Nagar, Chennai',
          isActive: true,
        },
      ]);
    case 'GET /picker/documents':
      return ok(demoDocuments());
    case 'GET /picker/kyc-status':
      return ok({
        documents: demoDocuments(),
        faceVerificationStatus: 'approved',
        vehicleCheckStatus: 'approved',
      });
    case 'GET /picker/onboarding/state':
      return ok({
        status: 'approved',
        hub: demo.profile.hub,
        steps: [],
        documents: demoDocuments(),
        kit: {acknowledged: true},
        training: {completed: true, progressPercent: 100},
      });
    case 'GET /picker/bank/accounts':
      return ok([demo.bank]);
    case 'POST /picker/bank/accounts':
      demo.bank = {
        ...demo.bank,
        accountHolderName: String(body.accountHolderName || ''),
        bankName: String(body.bankName || 'Bank'),
        accountNumberMasked: `•••• ${String(body.accountNumber || '').slice(-4)}`,
        ifscCode: String(body.ifscCode || ''),
        verificationStatus: 'pending',
      };
      return ok(demo.bank);
    // Uploads are acknowledged and dropped: the file never leaves the device.
    case 'POST /picker/documents':
      return ok({id: `review-upload-${++demo.seq}`, type: '', side: null, status: 'pending'});
    case 'POST /picker/uploads':
      return ok({url: `review-upload-${++demo.seq}`});
    case 'POST /picker/verify/face':
      return ok({submitted: true});

    case 'GET /picker/settings/preferences':
      return ok({...demo.prefs});
    case 'PUT /picker/settings/preferences':
      demo.prefs = {...demo.prefs, ...body};
      return ok({...demo.prefs});
    case 'GET /picker/config/cancel-reasons': {
      const bulk = query.includes('context=bulk');
      const reasons = bulk
        ? BULK_EXCEPTION_REASONS.map(r => ({id: r.id, label: r.label}))
        : CANCEL_REASONS.map(r => ({id: r.id, label: r.label, subtitle: r.sub}));
      return ok({context: bulk ? 'bulk' : 'standard', reasons});
    }
    case 'POST /picker/push-token':
      return ok({registered: false});
    case 'DELETE /picker/push-token':
      return ok({removed: true});
    case 'POST /picker/locations/track':
      // Accepted and dropped: a reviewer's position is never stored or sent.
      return ok({tracked: true, recordedAt: now});

    case 'GET /picker/notifications':
      return ok([
        {
          id: 'review-notification-1',
          type: 'info',
          title: 'Welcome to Selorg Rider',
          body: 'This is a demo account. Go online to see sample orders.',
          time: 'Today',
          read: demo.notificationRead,
        },
      ]);
    case 'PUT /picker/notifications/read-all':
    case 'PUT /picker/notifications/review-notification-1/read':
      demo.notificationRead = true;
      return ok({modified: 1});

    case 'GET /picker/support/tickets':
      return ok(demo.tickets);
    case 'POST /picker/support/tickets': {
      const ticket: SupportTicketDto = {
        id: `review-ticket-${++demo.seq}`,
        ticketNumber: `DEMO-T${demo.seq}`,
        subject: String(body.subject || 'Support request'),
        category: String(body.category || 'other'),
        status: 'open',
        createdAt: now,
      };
      demo.tickets.unshift(ticket);
      return ok(ticket);
    }
    case 'GET /picker/support/chat/messages':
      return ok({
        status: 'open',
        agentOnline: false,
        messages: demo.supportChat,
        unreadCount: 0,
      });
    case 'POST /picker/support/chat/messages': {
      const message: ChatMessageDto = {
        id: `review-support-${++demo.seq}`,
        me: true,
        text: String(body.text || ''),
        createdAt: now,
      };
      demo.supportChat.push(message);
      return ok(message);
    }

    case 'GET /picker/bulk/batch':
      return fail(404, 'No bulk batch is assigned to you.');
    case 'GET /picker/bulk/batches':
      return ok({batches: []});

    default:
      // Never fall through to the network with a demo session.
      return fail(501, NOT_IN_DEMO, 'DEMO_UNAVAILABLE');
  }
}

function demoDocuments() {
  return DOC_LIST.map(d => ({
    id: `review-doc-${d.code}`,
    type: d.code,
    side: null,
    status: 'approved',
  }));
}

function parseBody(body: unknown): Record<string, unknown> {
  if (typeof body !== 'string') {
    return {};
  }
  try {
    return (JSON.parse(body) as Record<string, unknown>) ?? {};
  } catch {
    return {};
  }
}

function handleLogin(
  path: string,
  body: Record<string, unknown>,
): ApiResult<unknown> | null {
  if (body.phone !== REVIEW_DEMO_PHONE) {
    return null;
  }
  switch (path) {
    case '/picker/auth/send-otp':
    case '/picker/auth/resend-otp':
      return ok({message: 'OTP sent successfully', deliveryStatus: 'sent'});
    case '/picker/auth/verify-otp':
      if (body.otp !== REVIEW_DEMO_OTP) {
        return fail(400, 'Incorrect code. Please try again.', 'INCORRECT_OTP');
      }
      demo = freshState();
      return ok({
        token: REVIEW_DEMO_TOKEN,
        isNewUser: false,
        nextScreen: 'main',
        user: {
          id: demo.profile.id,
          phone: REVIEW_DEMO_PHONE,
          email: null,
          name: demo.profile.name,
          loginMethod: 'mobile',
          status: 'ACTIVE',
          onboardingCompleted: true,
          rejectedReason: null,
          workforceRole: 'rider',
        },
      });
    default:
      return null;
  }
}

/** Position used when the demo account has no GPS fix, so a reviewer can finish a delivery. */
export function reviewDemoCoords(
  token?: string | null,
): {latitude: number; longitude: number} | null {
  return isReviewDemoToken(token)
    ? {latitude: HUB.latitude, longitude: HUB.longitude}
    : null;
}

export function isReviewDemoToken(token?: string | null): boolean {
  return token === REVIEW_DEMO_TOKEN;
}

/**
 * Answer for the review account, or null when the call belongs to the backend.
 * Public reads (`skipAuth`: config, legal text, FAQ) stay live for everyone.
 */
export function reviewDemoResponse<T>(
  path: string,
  opts: {
    method: string;
    body?: unknown;
    token: string | null;
    skipAuth?: boolean;
  },
): ApiResult<T> | null {
  const body = parseBody(opts.body);
  if (opts.skipAuth) {
    return handleLogin(path, body) as ApiResult<T> | null;
  }
  if (!isReviewDemoToken(opts.token)) {
    return null;
  }
  return handleSession(path, opts.method.toUpperCase(), body) as ApiResult<T>;
}
