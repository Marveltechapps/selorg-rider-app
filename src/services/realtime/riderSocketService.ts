import {io, type Socket} from 'socket.io-client';
import {environment} from '../../config/environment';
import {isReviewDemoToken} from '../../demo/reviewDemo';
import {getToken, setAccessTokenRefreshListener} from '../api/client';

type Listener = (payload: unknown) => void;

const HEARTBEAT_INTERVAL_MS = 25_000;
const HEARTBEAT_TIMEOUT_MS = 8_000;

function socketOrigin(): string {
  try {
    const base = environment.apiBaseUrl.replace(/\/api\/v1\/?$/i, '');
    return base || environment.apiBaseUrl;
  } catch {
    return environment.apiBaseUrl;
  }
}

/**
 * Rider order realtime — listens for handover / dispatch / assignment events.
 *
 * Improvements vs original:
 * - Exponential backoff with jitter (1 s → 2 → 4 → … → 30 s max)
 * - Application-level heartbeat (ping/pong) to detect silent connection drops
 * - Re-subscribes hub room and re-emits auth on every reconnect
 * - Fires a synthetic 'reconnect' event so callers can re-fetch missed orders
 * - `updateToken()` lets a fresh JWT be pushed to the socket after token refresh
 */
class RiderSocketService {
  private socket: Socket | null = null;
  private listeners = new Map<string, Set<Listener>>();
  private connected = false;
  private hubKey: string | null = null;

  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private pongTimeout: ReturnType<typeof setTimeout> | null = null;

  connect(token?: string | null, hubKey?: string | null): void {
    const authToken = token || getToken();
    if (
      !authToken ||
      environment.useMockData ||
      isReviewDemoToken(authToken)
    ) {
      return;
    }
    const nextHub = hubKey ?? this.hubKey;
    const hubMoved = Boolean(this.socket && nextHub && this.hubKey && nextHub !== this.hubKey);
    this.hubKey = nextHub;

    if (this.socket?.connected && !hubMoved) {
      if (nextHub) {
        this.socket.emit('subscribe:hub', nextHub);
      }
      return;
    }
    this.disconnect();

    this.socket = io(socketOrigin(), {
      transports: ['websocket', 'polling'],
      auth: {token: authToken, hubKey: this.hubKey || undefined},
      autoConnect: true,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 30_000,
      randomizationFactor: 0.4,
      reconnectionAttempts: Infinity,
    });

    this.socket.on('connect', () => {
      this.connected = true;
      if (__DEV__) {
        console.log('[Socket] ✅ Connected to', socketOrigin(), '| sid:', this.socket?.id);
      }
      if (this.hubKey) {
        this.socket?.emit('subscribe:hub', this.hubKey);
        if (__DEV__) {
          console.log('[Socket] 📡 Subscribed to hub:', this.hubKey);
        }
      }
      this.startHeartbeat();
    });

    this.socket.on('disconnect', (reason) => {
      this.connected = false;
      this.stopHeartbeat();
      if (__DEV__) {
        console.log('[Socket] ❌ Disconnected — reason:', reason);
      }
    });

    this.socket.on('connect_error', (err) => {
      this.connected = false;
      if (__DEV__) {
        console.log('[Socket] 🔴 Connection error:', err.message);
      }
    });

    this.socket.io.on('reconnect', (attempt) => {
      const freshToken = getToken();
      if (freshToken && this.socket) {
        this.socket.auth = {
          token: freshToken,
          hubKey: this.hubKey || undefined,
        };
      }
      if (__DEV__) {
        console.log('[Socket] 🔄 Reconnected after', attempt, 'attempt(s)');
      }
      // Fan out synthetic reconnect so screens can re-fetch any missed orders.
      this.listeners.get('reconnect')?.forEach(cb => cb(null));
    });

    // Pong handler for our application-level heartbeat.
    this.socket.on('pong', () => {
      if (__DEV__) {
        console.log('[Socket] 💓 Heartbeat pong received');
      }
      if (this.pongTimeout) {
        clearTimeout(this.pongTimeout);
        this.pongTimeout = null;
      }
      this.listeners.get('pong')?.forEach(cb => cb(null));
    });

    this.socket.on('realtime:ready', (data: unknown) => {
      if (__DEV__) {
        console.log('[Socket] 🟢 realtime:ready —', JSON.stringify(data));
      }
      this.listeners.get('realtime:ready')?.forEach(cb => cb(data));
    });

    const fan = (event: string) => (payload: unknown) => {
      if (__DEV__) {
        console.log(`[Socket] 📨 Event "${event}" —`, JSON.stringify(payload));
      }
      this.listeners.get(event)?.forEach(cb => cb(payload));
    };

    [
      'order:ready_for_dispatch',
      'order.handed_over',
      'order.hhd_scanned',
      'order.picked',
      'order.rider_accepted',
      'order.out_for_delivery',
      'order:assigned',
      // Withdrawal of an offer another rider just won, and the arrival ping the
      // darkstore shows the picker. Both are hub-room broadcasts.
      'order:taken',
      'order:rider_at_store',
      'order:status',
      'rider:docs_required',
      'rider:status_update',
      'rider:application_approved',
      'rider:application_rejected',
      'chat:message',
      'support:chat',
      'earnings:updated',
      // Admin moved this rider to another hub / edited the hub itself.
      'workforce:hub-changed',
      'hub:updated',
    ].forEach(event => this.socket?.on(event, fan(event)));
  }

  /** Manual liveness probe; the server answers with `pong`. Returns false when offline. */
  ping(): boolean {
    if (!this.socket?.connected) {
      return false;
    }
    this.socket.emit('ping');
    return true;
  }

  /** Push a fresh JWT and reconnect so the handshake uses it. */
  updateToken(token: string): void {
    if (!this.socket) {
      return;
    }
    this.socket.auth = {token, hubKey: this.hubKey || undefined};
    if (this.socket.connected) {
      this.socket.disconnect();
      this.socket.connect();
    }
  }

  disconnect(): void {
    this.stopHeartbeat();
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
    this.connected = false;
  }

  isConnected(): boolean {
    return this.connected;
  }

  on(event: string, cb: Listener): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(cb);
    return () => this.listeners.get(event)?.delete(cb);
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeatTimer = setInterval(() => {
      if (!this.socket?.connected) {
        return;
      }
      this.socket.emit('ping');
      this.pongTimeout = setTimeout(() => {
        if (__DEV__) {
          console.log('[Socket] ⚠️ Heartbeat pong timeout — forcing reconnect');
        }
        this.socket?.disconnect();
        this.socket?.connect();
      }, HEARTBEAT_TIMEOUT_MS);
    }, HEARTBEAT_INTERVAL_MS);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.pongTimeout) {
      clearTimeout(this.pongTimeout);
      this.pongTimeout = null;
    }
  }
}

export const riderSocketService = new RiderSocketService();

setAccessTokenRefreshListener(token => riderSocketService.updateToken(token));
