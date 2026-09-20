import {io, type Socket} from 'socket.io-client';
import {environment} from '../../config/environment';
import {getToken} from '../api/client';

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
    if (!authToken || environment.useMockData) {
      return;
    }
    this.hubKey = hubKey ?? this.hubKey;

    if (this.socket?.connected) {
      if (hubKey) {
        this.socket.emit('subscribe:hub', hubKey);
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
      if (this.hubKey) {
        this.socket?.emit('subscribe:hub', this.hubKey);
      }
      this.startHeartbeat();
    });

    this.socket.on('disconnect', () => {
      this.connected = false;
      this.stopHeartbeat();
    });

    // On reconnect: re-send current auth token so the server can re-validate.
    this.socket.on('connect_error', () => {
      this.connected = false;
    });

    this.socket.io.on('reconnect', () => {
      const freshToken = getToken();
      if (freshToken && this.socket) {
        this.socket.auth = {
          token: freshToken,
          hubKey: this.hubKey || undefined,
        };
      }
      // Fan out synthetic reconnect so screens can re-fetch any missed orders.
      this.listeners.get('reconnect')?.forEach(cb => cb(null));
    });

    // Pong handler for our application-level heartbeat.
    this.socket.on('pong', () => {
      if (this.pongTimeout) {
        clearTimeout(this.pongTimeout);
        this.pongTimeout = null;
      }
    });

    const fan = (event: string) => (payload: unknown) => {
      this.listeners.get(event)?.forEach(cb => cb(payload));
    };

    [
      'order:ready_for_dispatch',
      'order.handed_over',
      'order.hhd_scanned',
      'order.picked',
      'order.rider_accepted',
      'order.out_for_delivery',
      'realtime:ready',
      'order:assigned',
      'order:status',
    ].forEach(event => this.socket?.on(event, fan(event)));
  }

  /** Push a fresh JWT without dropping the connection. */
  updateToken(token: string): void {
    if (this.socket) {
      this.socket.auth = {token, hubKey: this.hubKey || undefined};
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
        // No pong received — force a reconnect.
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
