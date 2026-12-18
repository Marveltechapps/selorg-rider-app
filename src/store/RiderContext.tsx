import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from 'react';
import {DeviceEventEmitter} from 'react-native';
import {authApi} from '../services/api/authApi';
import {
  clearToken,
  hydrateToken,
  setUnauthorizedHandler,
  tryRefreshToken,
} from '../services/api/client';
import {profileApi} from '../services/api/profileApi';
import {configApi} from '../services/api/configApi';
import {supportApi} from '../services/api/supportApi';
import {bulkApi} from '../services/api/bulkApi';
import {riderApi} from '../services/api/riderApi';
import {storageService, STORAGE_KEYS} from '../services/storage/storageService';
import {resetTo} from '../navigation/navigationRef';
import {SLOTS} from '../mock';
import {isSlotBooked} from './selectors';
import {
  applyRemoteConfig,
  configQueryParams,
  getAppConfig,
  normalizeLanguage,
} from '../config/appConfig';
import {
  enableAndReadGps,
  setLocationSharingEnabled,
  setBackgroundLocationEnabled,
  startLocationTracking,
  stopLocationTracking,
} from '../services/location/locationTracker';
import {
  startDutyService,
  stopDutyService,
} from '../services/background/dutyService';
import {registerPushTokenIfAvailable, unregisterPushToken} from '../services/push/pushService';
import type {
  BulkExceptionReasonId,
  CancelReasonId,
  ContactVia,
  FlowScreen,
  IncomingOrderPayload,
  LoginMethod,
  PayMethod,
} from '../types';
import type {AuthUserDto} from '../types/api';
import {reducer} from './reducer';
import {initialState, RiderState} from './state';
import {
  clearedOrderPatch,
  normalizeVehicleType,
  toggleVehicleType,
} from '../constants/vehicles';
import {
  authTargetError,
  isValidOtp,
  normalizeEmail,
  sanitizeVehicleRegistration,
} from '../utils/validation';

type BulkReturn = 'BulkActive' | 'BulkOverview' | 'BulkAllStops';

function mapAccountStatus(user?: AuthUserDto | null): RiderState['accountStatus'] {
  if (!user) {return 'none';}
  const s = (user.status || '').toLowerCase();
  if (s === 'rejected') {return 'none';}
  if (s === 'active' || s === 'approved') {return 'approved';}
  if (s === 'docs_required') {return 'docs_required';}
  // Explicitly submitted — always pending regardless of onboardingCompleted flag
  if (s === 'pending' || s === 'under_review') {return 'pending';}
  // No explicit status yet — gate on whether onboarding was submitted
  if (!user.onboardingCompleted) {return 'none';}
  return 'pending';
}

function isRejected(user?: AuthUserDto | null): boolean {
  return (user?.status || '').toLowerCase() === 'rejected';
}

function nextRouteFromScreen(nextScreen?: string, user?: AuthUserDto | null): keyof import('../types/navigation').RootStackParamList {
  const ns = (nextScreen || '').toLowerCase();
  if (ns.includes('reject')) {
    return 'Rejected';
  }
  if (ns.includes('pending') || ns.includes('review')) {
    return 'Pending';
  }
  if (ns.includes('onboard') || ns.includes('welcome') || ns === 'obwelcome') {
    return 'ObWelcome';
  }
  if (ns === 'main' || ns === 'home') {
    return 'Main';
  }
  const status = (user?.status || '').toLowerCase();
  if (status === 'rejected') {
    return 'Rejected';
  }
  if (!user?.onboardingCompleted) {
    return 'ObWelcome';
  }
  return 'Main';
}

interface RiderActions {
  patch(patch: Partial<RiderState>): void;

  setAuthIntent(i: 'login' | 'signup'): void;
  toggleAuthIntent(): void;
  setLoginMethod(m: LoginMethod): void;
  setPhone(v: string): void;
  setEmail(v: string): void;
  setOtp(v: string): void;
  setOtpDigit(index: number, digit: string): void;
  resetOtp(): void;
  sendOtp(): Promise<{ok: boolean; error?: string}>;
  resendOtp(): Promise<{ok: boolean; error?: string}>;
  verifyOtp(intentOverride?: 'login' | 'signup' | null): Promise<{ok: boolean; error?: string; route?: string}>;

  goOnline(): Promise<{ok: boolean; error?: string}>;
  goOffline(): Promise<{ok: boolean; error?: string}>;
  toggleBreak(): Promise<{ok: boolean; error?: string}>;
  openShiftSheet(): void;
  closeShiftSheet(): void;
  pickShift(id: string): void;
  startShift(): void;
  toggleBooked(id: string): Promise<{ok: boolean; error?: string}>;

  acceptOrder(orderId: string): void;
  /** Focus a different accepted order, keeping the current one's progress. */
  switchActiveOrder(orderId: string): void;
  setFlow(f: Exclude<FlowScreen, null>): void;
  toggleItem(index: number): void;
  togglePhoto(): void;
  finishFlow(): void;

  setObName(v: string): void;
  setObEmail(v: string): void;
  setObVehicle(id: string): void;
  setObVehicleNo(v: string): void;
  setObHub(id: string, name?: string): void;
  toggleObDoc(code: string): void;
  setObDocs(docs: Record<string, boolean>): void;
  toggleObKit(id: string): void;
  playVideo(): void;
  enableLocation(): Promise<void>;
  submitOnboard(): void;
  approveAccount(): void;
  resubmitDocs(): void;
  enterApp(): void;
  logout(): Promise<void>;

  setPrev(p: 'home' | 'profile'): void;

  openDeposit(): void;
  closeDeposit(): void;
  setDepositAmt(v: string): void;
  depositAll(): void;
  setPayMethod(m: PayMethod): void;
  confirmDeposit(ref: string, amount: number, methodName: string): void;

  setContactVia(v: ContactVia): void;
  setChatInput(v: string): void;
  /** Sends the typed support message. Resolves to an error message, or null on success. */
  sendChat(): Promise<string | null>;
  receiveChat(text: string): void;

  openCancel(): void;
  closeCancel(): void;
  setCancelReason(id: CancelReasonId): void;
  setCancelNote(v: string): void;
  confirmCancel(): void;
  finishCancel(): void;

  toggleSetting(id: 'push' | 'location' | 'sound'): Promise<void>;
  openLang(): void;
  closeLang(): void;
  setLanguage(id: string): Promise<void>;

  setHistoryFilter(f: 'all' | 'standard' | 'bulk'): void;

  showIncomingOrder(payload: IncomingOrderPayload): void;
  dismissIncomingOrder(): void;
  dismissIncomingOrderById(orderId: string): void;
  clearCancelledOrder(orderId: string): void;
  setPendingNotificationOrderId(id: string | null): void;

  toggleVehicleMode(): Promise<void>;
  setBulkStatus(s: RiderState['bulkBatchStatus']): void;
  setBulkReturn(r: BulkReturn): void;
  toggleBulkBag(bag: string): Promise<void>;
  startBulkDelivery(): Promise<boolean>;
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
  otpRefs: React.MutableRefObject<Record<number, unknown>>;
}

const RiderContext = createContext<RiderContextValue | null>(null);

export function RiderProvider({children}: {children: React.ReactNode}) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const otpRefs = useRef<Record<number, unknown>>({});
  const stateRef = useRef(state);
  stateRef.current = state;
  /** True while cold-start session restore is in flight — skip nav resets. */
  const restoringRef = useRef(true);
  /** Bumped on forced logout so in-flight restore can abort safely. */
  const sessionEpochRef = useRef(0);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      // During cold-start restore, suppress forced logout — the restore flow
      // itself decides whether to use the cached user or show login.
      if (restoringRef.current) {
        return;
      }
      void clearToken();
      sessionEpochRef.current += 1;
      const wasAuthenticated = stateRef.current.isAuthenticated;
      dispatch({type: 'LOGOUT'});
      if (!wasAuthenticated) {
        return;
      }
      resetTo('AuthLanding');
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    let cancelled = false;
    restoringRef.current = true;
    const epochAtStart = sessionEpochRef.current;

    const finishUnauthenticated = () => {
      dispatch({
        type: 'PATCH',
        patch: {sessionReady: true, isAuthenticated: false},
      });
    };

    const finishFromCachedUser = (user: AuthUserDto) => {
      dispatch({
        type: 'PATCH',
        patch: {
          sessionReady: true,
          isAuthenticated: true,
          accountStatus: mapAccountStatus(user),
          accountRejected: isRejected(user),
          epName: user.name || '',
          epEmail: user.email || '',
          phone: user.phone || '',
          email: user.email || '',
          onboarded: mapAccountStatus(user) === 'approved',
        },
      });
    };

    (async () => {
      let user: AuthUserDto | null = null;
      try {
        // Remote config is best-effort decoration and must never be able to
        // abort session restore. It used to sit bare in this try block, so when
        // `getConfig` threw synchronously the whole restore jumped to `catch`
        // before `hydrateToken()` had even run, and a signed-in rider was shown
        // the login screen on every cold start.
        try {
          const {platform, appVersion} = configQueryParams();
          void configApi
            .getConfig(platform, appVersion)
            .then(remoteConfig => {
              if (!cancelled && remoteConfig.ok) {
                applyRemoteConfig(remoteConfig.data);
              }
            })
            .catch(() => {});
        } catch {
          // Ignore: a config failure is not a session failure.
        }

        const token = await hydrateToken();
        if (cancelled) {
          return;
        }
        if (!token) {
          finishUnauthenticated();
          return;
        }

        // Rotate an expired JWT before the first profile call so a night of
        // idle time does not look like a forced logout on cold start.
        try {
          await tryRefreshToken();
        } catch {
          // Keep the stored token; profile fetch + 401 interceptor handle revoke.
        }

        // Load cached user from storage.
        const storedUser = await storageService.get(STORAGE_KEYS.user);
        if (storedUser) {
          try {
            user = JSON.parse(storedUser) as AuthUserDto;
          } catch {
            user = null;
          }
        }

        // If we have both a token and a cached user, restore immediately so the
        // rider lands on Home without waiting for the network round-trip.
        if (user) {
          finishFromCachedUser(user);
        }

        // Refresh from server in the background regardless.
        const profile = await profileApi.getProfile();
        if (cancelled || sessionEpochRef.current !== epochAtStart) {
          return;
        }
        if (!profile.ok || !profile.data) {
          // API failed — already restored from cache above (if available).
          // A dropped network or a refresh that could not reach the server
          // must not erase a token that is still in storage.
          const keepSession =
            profile.status === 0 || profile.appCode === 'AUTH_REFRESH_UNAVAILABLE';
          if (!user && !keepSession) {
            await clearToken();
            await storageService.remove(STORAGE_KEYS.user);
            finishUnauthenticated();
          } else if (!user && keepSession) {
            finishUnauthenticated();
          }
          return;
        }
        const p = profile.data;

        const freshUser: AuthUserDto = {
          id: p.id,
          phone: p.phone,
          email: p.email,
          name: p.name,
          loginMethod: user?.loginMethod || 'mobile',
          status: p.status,
          onboardingCompleted: p.status?.toLowerCase() !== 'pending',
          rejectedReason: null,
        };
        void storageService.set(STORAGE_KEYS.user, JSON.stringify(freshUser));

        const vehicleType =
          normalizeVehicleType(p.vehicle?.type) ?? initialState.vehicleType;
        const prefs = await configApi.getPreferences({soft: true});
        if (cancelled || sessionEpochRef.current !== epochAtStart) {
          return;
        }
        const patch: Partial<RiderState> = {
          sessionReady: true,
          isAuthenticated: true,
          accountStatus: mapAccountStatus(freshUser),
          accountRejected: isRejected(freshUser),
          epName: p.name || user?.name || '',
          epEmail: p.email || user?.email || '',
          epVehicle: p.vehicle?.registrationNumber || p.vehicle?.label || '',
          epHubId: p.hub?.id || null,
          phone: p.phone || user?.phone || '',
          email: p.email || user?.email || '',
          floatingCash: p.floatCash ?? 0,
          onboarded: true,
          vehicleType,
        };
        if (prefs.ok && prefs.data) {
          patch.toggles = {
            push: prefs.data.pushNotifications,
            location: prefs.data.locationSharing,
            sound: prefs.data.orderSoundAlerts,
          };
          patch.language = normalizeLanguage(prefs.data.language);
        }
        const breakStatus = await riderApi.getBreakStatus();
        if (!cancelled && breakStatus.ok && breakStatus.data) {
          patch.isOnBreak = !!breakStatus.data.onBreak;
        }
        dispatch({type: 'PATCH', patch});
      } catch {
        if (!cancelled && sessionEpochRef.current === epochAtStart) {
          if (user) {
            finishFromCachedUser(user);
          } else {
            finishUnauthenticated();
          }
        }
      } finally {
        if (!cancelled) {
          restoringRef.current = false;
          if (!stateRef.current.sessionReady) {
            dispatch({
              type: 'PATCH',
              patch: {sessionReady: true},
            });
          }
        }
      }
    })();
    return () => {
      cancelled = true;
      restoringRef.current = false;
    };
  }, []);

  // Onboarding draft survives an app kill; hydrate before the first save so an
  // empty fresh state never overwrites it.
  const draftHydratedRef = useRef(false);
  const onboarding =
    state.sessionReady && state.isAuthenticated && state.accountStatus === 'none';
  useEffect(() => {
    if (!state.sessionReady) {
      return;
    }
    if (!state.isAuthenticated) {
      draftHydratedRef.current = false;
      return;
    }
    if (state.accountStatus !== 'none') {
      void storageService.remove(STORAGE_KEYS.onboardingDraft);
      return;
    }
    if (draftHydratedRef.current) {
      return;
    }
    let cancelled = false;
    void storageService.get(STORAGE_KEYS.onboardingDraft).then(raw => {
      if (cancelled) {
        return;
      }
      draftHydratedRef.current = true;
      if (!raw) {
        return;
      }
      try {
        const d = JSON.parse(raw) as Partial<RiderState>;
        const s = stateRef.current;
        dispatch({
          type: 'PATCH',
          patch: {
            obName: s.obName || d.obName || '',
            obEmail: s.obEmail || d.obEmail || '',
            obVehicle: s.obVehicle ?? d.obVehicle ?? null,
            obVehicleNo: s.obVehicleNo || d.obVehicleNo || '',
            obHub: s.obHub ?? d.obHub ?? null,
            obHubName: s.obHubName || d.obHubName || '',
            obKit: Object.keys(s.obKit).length ? s.obKit : d.obKit ?? {},
            obVideo: s.obVideo || !!d.obVideo,
            obBankHolder: s.obBankHolder || d.obBankHolder || '',
            obBankIfsc: s.obBankIfsc || d.obBankIfsc || '',
            obBankName: s.obBankName || d.obBankName || '',
            obBankBranch: s.obBankBranch || d.obBankBranch || '',
            obBankAccountMasked:
              s.obBankAccountMasked || d.obBankAccountMasked || '',
            obBankSaved: s.obBankSaved || !!d.obBankSaved,
          },
        });
      } catch {
        void storageService.remove(STORAGE_KEYS.onboardingDraft);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [state.sessionReady, state.isAuthenticated, state.accountStatus]);

  useEffect(() => {
    if (!onboarding || !draftHydratedRef.current) {
      return;
    }
    // Persist review-safe bank fields only — never full account numbers.
    void storageService.set(
      STORAGE_KEYS.onboardingDraft,
      JSON.stringify({
        obName: state.obName,
        obEmail: state.obEmail,
        obVehicle: state.obVehicle,
        obVehicleNo: state.obVehicleNo,
        obHub: state.obHub,
        obHubName: state.obHubName,
        obKit: state.obKit,
        obVideo: state.obVideo,
        obBankHolder: state.obBankHolder,
        obBankIfsc: state.obBankIfsc,
        obBankName: state.obBankName,
        obBankBranch: state.obBankBranch,
        obBankAccountMasked: state.obBankAccountMasked,
        obBankSaved: state.obBankSaved,
      }),
    );
  }, [
    onboarding,
    state.obName,
    state.obEmail,
    state.obVehicle,
    state.obVehicleNo,
    state.obHub,
    state.obHubName,
    state.obKit,
    state.obVideo,
    state.obBankHolder,
    state.obBankIfsc,
    state.obBankName,
    state.obBankBranch,
    state.obBankAccountMasked,
    state.obBankSaved,
  ]);

  const actions = useMemo<RiderActions>(() => {
    const p = (patch: Partial<RiderState>) => dispatch({type: 'PATCH', patch});
    return {
      patch: p,

      setAuthIntent: i => p({authIntent: i, loginNotFound: false}),
      toggleAuthIntent: () =>
        p({
          authIntent:
            stateRef.current.authIntent === 'signup' ? 'login' : 'signup',
          loginNotFound: false,
        }),
      setLoginMethod: m => p({loginMethod: m}),
      setPhone: v => p({phone: v.replace(/\D/g, '').slice(0, 10)}),
      setEmail: v => p({email: v.trim()}),
      setOtp: v =>
        p({
          otp: v.replace(/\D/g, '').slice(0, getAppConfig().otpLength),
          otpError: '',
        }),
      setOtpDigit: (index, digit) =>
        dispatch({type: 'SET_OTP_DIGIT', index, digit}),
      resetOtp: () => p({otp: '', otpError: ''}),

      sendOtp: async () => {
        const s = stateRef.current;
        const fieldError = authTargetError(s.loginMethod, s.email, s.phone);
        if (fieldError) {
          return {ok: false, error: fieldError};
        }
        p({
          authBusy: true,
          loginNotFound: false,
          otpError: '',
        });
        try {
          const target =
            s.loginMethod === 'email' ? normalizeEmail(s.email) : s.phone;
          const intent = s.authIntent || 'login';
          const result = await authApi.sendOtp(s.loginMethod, target, intent);
          if (!result.ok) {
            if (
              result.appCode === 'ACCOUNT_NOT_FOUND' ||
              result.appCode === 'USER_NOT_FOUND'
            ) {
              p({loginNotFound: true});
            }
            return {ok: false, error: result.error};
          }
          return {ok: true};
        } catch (err) {
          return {
            ok: false,
            error:
              err instanceof Error && err.message
                ? err.message
                : 'Network unavailable.',
          };
        } finally {
          p({authBusy: false});
        }
      },

      resendOtp: async () => {
        const s = stateRef.current;
        const fieldError = authTargetError(s.loginMethod, s.email, s.phone);
        if (fieldError) {
          return {ok: false, error: fieldError};
        }
        const target =
          s.loginMethod === 'email' ? normalizeEmail(s.email) : s.phone;
        const intent = s.authIntent || 'login';
        const result = await authApi.resendOtp(s.loginMethod, target, intent);
        if (!result.ok) {
          if (
            result.appCode === 'ACCOUNT_NOT_FOUND' ||
            result.appCode === 'USER_NOT_FOUND'
          ) {
            p({loginNotFound: true});
          }
          return {ok: false, error: result.error};
        }
        return {ok: true};
      },

      verifyOtp: async (intentOverride) => {
        const s = stateRef.current;
        const otpLen = getAppConfig().otpLength;
        if (!isValidOtp(s.otp, otpLen)) {
          return {ok: false, error: `Enter the ${otpLen}-digit code`};
        }
        const fieldError = authTargetError(s.loginMethod, s.email, s.phone);
        if (fieldError) {
          return {ok: false, error: fieldError};
        }
        const intent =
          intentOverride !== undefined
            ? intentOverride
            : s.authIntent || 'login';
        if (intentOverride === 'signup' || intentOverride === 'login') {
          p({authIntent: intentOverride, loginNotFound: false, otpError: ''});
        }
        p({authBusy: true, otpError: ''});
        try {
          const target =
            s.loginMethod === 'email' ? normalizeEmail(s.email) : s.phone;
          const result = await authApi.verifyOtp(
            s.loginMethod,
            target,
            s.otp,
            intent,
          );
          if (!result.ok || !result.data) {
            if (
              result.appCode === 'ACCOUNT_NOT_FOUND' ||
              result.appCode === 'USER_NOT_FOUND'
            ) {
              p({loginNotFound: true, otpError: result.error || ''});
            } else {
              p({
                otpError: result.error || 'Incorrect code. Please try again.',
                otp: '',
              });
            }
            return {ok: false, error: result.error};
          }
          const data = result.data;
          // Mirror Picker app: reject cross-role email/phone sessions early.
          if (data.user?.workforceRole === 'picker') {
            await clearToken();
            await storageService.remove(STORAGE_KEYS.user);
            p({
              isAuthenticated: false,
              otpError:
                'This account is registered as a Picker. Please use the Picker app.',
              otp: '',
            });
            return {
              ok: false,
              error:
                'This account is registered as a Picker. Please use the Picker app.',
            };
          }
          const route = nextRouteFromScreen(data.nextScreen, data.user);
          const patch: Partial<RiderState> = {
            isAuthenticated: true,
            accountStatus: mapAccountStatus(data.user),
            accountRejected: isRejected(data.user),
            epName: data.user?.name || '',
            epEmail: data.user?.email || '',
            phone: data.user?.phone || s.phone,
            email: data.user?.email || s.email,
            otpError: '',
            onboarded: route === 'Main',
          };
          if (route === 'Main') {
            const profile = await profileApi.getProfile();
            if (profile.ok && profile.data) {
              const vehicleType = normalizeVehicleType(profile.data.vehicle?.type);
              if (vehicleType) {
                patch.vehicleType = vehicleType;
              }
              patch.epVehicle =
                profile.data.vehicle?.registrationNumber ||
                profile.data.vehicle?.label ||
                patch.epVehicle ||
                '';
              patch.epName = profile.data.name || patch.epName;
              patch.floatingCash = profile.data.floatCash ?? 0;
              if (profile.data.hub?.id) {
                patch.epHubId = profile.data.hub.id;
              }
              // Persist user so next app open can restore instantly from cache.
              void storageService.set(
                STORAGE_KEYS.user,
                JSON.stringify({
                  id: profile.data.id,
                  phone: profile.data.phone,
                  email: profile.data.email,
                  name: profile.data.name,
                  loginMethod: s.loginMethod || 'mobile',
                  status: profile.data.status,
                  onboardingCompleted: profile.data.status?.toLowerCase() !== 'pending',
                  rejectedReason: null,
                }),
              );
            }
          }
          p(patch);
          return {ok: true, route};
        } catch (err) {
          const message =
            err instanceof Error && err.message
              ? err.message
              : 'Network unavailable.';
          p({otpError: message, otp: ''});
          return {ok: false, error: message};
        } finally {
          p({authBusy: false});
        }
      },

      goOnline: async () => {
        const result = await riderApi.goOnline();
        if (result.ok) {
          dispatch({type: 'TOGGLE_ONLINE_ON'});
          // Foreground service + background GPS keep the socket and location
          // pings alive once the app leaves the screen. Never block the toggle.
          setBackgroundLocationEnabled(true);
          void startDutyService();
          void startLocationTracking();
          // Server demotes scope=all → mine while offline. Refresh immediately
          // so store-wide available offers appear without waiting for a socket
          // event or navigating to the Orders tab. Backend also pushes open
          // offers on go-online; this poll covers API list visibility.
          DeviceEventEmitter.emit('rider:orders_refresh');
          return {ok: true};
        }
        if (__DEV__) {
          console.warn('[goOnline] failed:', result.error, result.status);
        }
        return {
          ok: false,
          error: result.error || "Couldn't go online. Try again.",
        };
      },
      goOffline: async () => {
        const result = await riderApi.goOffline();
        if (!result.ok) {
          return {
            ok: false,
            error: result.error || "Couldn't go offline, try again",
          };
        }
        dispatch({type: 'TOGGLE_ONLINE_OFF'});
        // Drop open offers from local state — offline riders must not keep
        // stale Available cards that other riders can still claim.
        const kept = stateRef.current.orders.filter(
          o =>
            o.assignedToMe ||
            o.riderStage === 'accepted' ||
            o.riderStage === 'at_store' ||
            o.riderStage === 'picked_up',
        );
        p({orders: kept});
        stopLocationTracking();
        setBackgroundLocationEnabled(false);
        void stopDutyService();
        return {ok: true};
      },
      toggleBreak: async () => {
        const onBreak = stateRef.current.isOnBreak;
        const result = onBreak ? await riderApi.endBreak() : await riderApi.startBreak();
        if (!result.ok) {
          return {
            ok: false,
            error: result.error || (onBreak ? "Couldn't end the break. Try again." : "Couldn't start a break. Try again."),
          };
        }
        dispatch({type: 'SET_BREAK', onBreak: result.data?.onBreak ?? !onBreak});
        return {ok: true};
      },
      openShiftSheet: () =>
        p({
          shiftSheetOpen: true,
          pickedShiftId:
            stateRef.current.activeShiftId ||
            stateRef.current.shifts[0]?.id ||
            null,
        }),
      closeShiftSheet: () => p({shiftSheetOpen: false}),
      pickShift: id => p({pickedShiftId: id}),
      startShift: () => dispatch({type: 'START_SHIFT'}),
      toggleBooked: async id => {
        const s = stateRef.current;
        const currentlyBooked = isSlotBooked(s, id);
        // Dummy design slots (s1–s4) are local-only — no backend IDs.
        if (!id || SLOTS.some(sl => sl.id === id) || !/^[a-f\d]{24}$/i.test(id)) {
          dispatch({type: 'TOGGLE_BOOKED', id});
          return {ok: true};
        }
        try {
          const result = await riderApi.bookShift(id, !currentlyBooked);
          if (result.ok) {
            dispatch({type: 'TOGGLE_BOOKED', id});
            return {ok: true};
          }
          return {
            ok: false,
            error: result.error || 'Could not update shift booking',
          };
        } catch {
          return {ok: false, error: 'Could not update shift booking'};
        }
      },

      acceptOrder: orderId => dispatch({type: 'ACCEPT_ORDER', orderId}),
      switchActiveOrder: orderId =>
        dispatch({type: 'SWITCH_ACTIVE_ORDER', orderId}),
      setFlow: f => p({flowScreen: f}),
      toggleItem: index => dispatch({type: 'TOGGLE_ITEM', index}),
      togglePhoto: () => p({photoTaken: !stateRef.current.photoTaken}),
      finishFlow: () => dispatch({type: 'FINISH_FLOW'}),

      setObName: v => p({obName: v}),
      setObEmail: v => p({obEmail: v}),
      setObVehicle: id => {
        const vehicleType = normalizeVehicleType(id) ?? stateRef.current.vehicleType;
        p({obVehicle: id, vehicleType});
      },
      setObVehicleNo: v => p({obVehicleNo: sanitizeVehicleRegistration(v)}),
      setObHub: (id, name?) => p({obHub: id, obHubName: name || id || ''}),
      toggleObDoc: code => dispatch({type: 'TOGGLE_OB_DOC', code}),
      setObDocs: docs => p({obDocs: docs}),
      toggleObKit: id => dispatch({type: 'TOGGLE_OB_KIT', id}),
      playVideo: () => p({obVideo: true}),
      enableLocation: async () => {
        p({locStage: 'locating'});
        try {
          await enableAndReadGps();
          p({locStage: 'ready'});
        } catch {
          p({locStage: 'idle'});
        }
      },
      submitOnboard: () => p({accountStatus: 'pending', accountRejected: false}),
      approveAccount: () => p({accountStatus: 'approved'}),
      resubmitDocs: () => dispatch({type: 'RESUBMIT_DOCS'}),
      enterApp: () => dispatch({type: 'ENTER_APP'}),
      logout: async () => {
        await Promise.allSettled([
          authApi.logout(),
          unregisterPushToken(),
          storageService.remove(STORAGE_KEYS.onboardingDraft),
        ]);
        dispatch({type: 'LOGOUT'});
        resetTo('AuthLanding');
      },

      setPrev: pv => p({prev: pv}),

      openDeposit: () =>
        p({depositStage: 'form', depositAmt: '', depositError: ''}),
      closeDeposit: () => p({depositStage: null, depositError: ''}),
      setDepositAmt: v =>
        p({depositAmt: v.replace(/\D/g, '').slice(0, 5), depositError: ''}),
      depositAll: () =>
        p({
          depositAmt: String(stateRef.current.floatingCash),
          depositError: '',
        }),
      setPayMethod: m => p({payMethod: m}),
      confirmDeposit: (ref, amount, methodName) =>
        dispatch({type: 'CONFIRM_DEPOSIT', ref, amount, methodName}),

      setContactVia: v => p({contactVia: v}),
      setChatInput: v => p({chatInput: v}),
      sendChat: async () => {
        const s = stateRef.current;
        const t = s.chatInput.trim();
        if (!t) {
          return null;
        }
        dispatch({type: 'SEND_CHAT'});
        const sent = await supportApi.sendChatMessage(t);
        if (!sent.ok) {
          // Drop the optimistic bubble and give the text back, so the rider
          // sees the failure instead of a message that silently vanishes on
          // the next poll.
          const cur = stateRef.current;
          const idx = cur.chat.map(m => m.me && m.text === t).lastIndexOf(true);
          p({
            chat: idx >= 0 ? cur.chat.filter((_, i) => i !== idx) : cur.chat,
            chatInput: cur.chatInput ? cur.chatInput : t,
          });
          return sent.error || 'Message not sent. Please try again.';
        }
        const msgs = await supportApi.getChatMessages();
        if (msgs.ok && msgs.data?.messages) {
          p({
            chat: msgs.data.messages.map(m => ({me: m.me, text: m.text})),
          });
        }
        return null;
      },
      receiveChat: text => dispatch({type: 'RECEIVE_CHAT', text}),

      openCancel: () =>
        p({cancelStage: 'form', cancelReason: null, cancelNote: ''}),
      closeCancel: () => p({cancelStage: null}),
      setCancelReason: id => p({cancelReason: id}),
      setCancelNote: v => p({cancelNote: v}),
      confirmCancel: () => dispatch({type: 'CONFIRM_CANCEL'}),
      finishCancel: () => dispatch({type: 'FINISH_CANCEL'}),

      toggleSetting: async id => {
        const s = stateRef.current;
        const next = !s.toggles[id];
        dispatch({type: 'TOGGLE_SETTING', id});
        const toggles = {...s.toggles, [id]: next};
        if (id === 'location') {
          setLocationSharingEnabled(next);
        }
        if (id === 'push' && next) {
          void registerPushTokenIfAvailable();
        }
        const result = await configApi.updatePreferences({
          pushNotifications: toggles.push,
          locationSharing: toggles.location,
          orderSoundAlerts: toggles.sound,
        });
        if (result.ok && result.data) {
          p({
            toggles: {
              push: result.data.pushNotifications,
              location: result.data.locationSharing,
              sound: result.data.orderSoundAlerts,
            },
          });
          setLocationSharingEnabled(result.data.locationSharing);
          if (result.data.pushNotifications) {
            void registerPushTokenIfAvailable();
          }
        }
      },
      openLang: () => p({langOpen: true}),
      closeLang: () => p({langOpen: false}),
      setLanguage: async id => {
        const code = normalizeLanguage(id);
        p({language: code, langOpen: false});
        await configApi.updatePreferences({language: code});
      },

      setHistoryFilter: f => p({historyFilter: f}),

      showIncomingOrder: payload =>
        dispatch({type: 'SHOW_INCOMING_ORDER', payload}),
      dismissIncomingOrder: () => dispatch({type: 'DISMISS_INCOMING_ORDER'}),
      dismissIncomingOrderById: orderId =>
        dispatch({type: 'DISMISS_INCOMING_ORDER_BY_ID', orderId}),
      clearCancelledOrder: orderId =>
        dispatch({type: 'ORDER_REMOTE_CANCELLED', orderId}),
      setPendingNotificationOrderId: id =>
        p({pendingNotificationOrderId: id}),

      toggleVehicleMode: async () => {
        const s = stateRef.current;
        const previous = s.vehicleType;
        const next = toggleVehicleType(previous);
        p({
          vehicleType: next,
          ...clearedOrderPatch(),
        });
        const result = await profileApi.updateProfile({vehicleType: next});
        if (!result.ok) {
          p({
            vehicleType: previous,
            ...clearedOrderPatch(),
            ordersLoading: false,
            ordersError: result.error || 'Could not update vehicle mode',
          });
          return;
        }
        if (result.data?.vehicle?.type) {
          const synced =
            normalizeVehicleType(result.data.vehicle.type) ?? next;
          p({
            vehicleType: synced,
            epVehicle:
              result.data.vehicle.registrationNumber ||
              result.data.vehicle.label ||
              s.epVehicle,
          });
        }
      },
      setBulkStatus: st => p({bulkBatchStatus: st}),
      setBulkReturn: r => p({bulkReturnTo: r}),
      toggleBulkBag: async bag => {
        const s = stateRef.current;
        const willLoad = !s.bulkLoaded[bag];
        const result = await bulkApi.loadBag(
          bag,
          s.bulkBatchId || undefined,
          willLoad,
        );
        if (!result.ok) {
          return;
        }
        dispatch({type: 'TOGGLE_BULK_BAG', bag});
      },
      startBulkDelivery: async () => {
        const s = stateRef.current;
        const result = await bulkApi.startDelivery(
          s.bulkBatchId || undefined,
        );
        if (!result.ok) {
          return false;
        }
        dispatch({type: 'START_BULK_DELIVERY'});
        return true;
      },
      bulkPhaseAdvance: () => dispatch({type: 'BULK_PHASE_ADVANCE'}),
      toggleBulkPhoto: () =>
        p({bulkPhotoTaken: !stateRef.current.bulkPhotoTaken}),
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
  }, []);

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

export {nextRouteFromScreen, mapAccountStatus};
