import React, {useEffect, useMemo, useRef, useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {WebView, type WebViewMessageEvent} from 'react-native-webview';
import {ObStepLayout} from './ObStepLayout';
import {AppText} from '../../components/common/AppText';
import {Checkbox} from '../../components/inputs/Checkbox';
import {
  BagIcon,
  TshirtIcon,
  IdCardIcon,
  HelmetIcon,
  CheckCircleSolidIcon,
} from '../../components/common/Icons';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {profileApi} from '../../services/api';
import {
  KIT_LIST,
  TRAINING_REQUIRED_SECONDS,
  TRAINING_VIDEO_TITLE,
} from '../../mock';
import {colors} from '../../theme';

const BRIEFING = [
  'Confirm the order and the address before you leave the hub.',
  'Ride with a helmet and keep the bag closed.',
  'At the door, take the proof photo while you are at the drop.',
];

function buildLocalVideoHtml(videoUri: string): string {
  const safeUri = videoUri.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
  <style>
    html, body { margin: 0; padding: 0; background: #111827; height: 100%; overflow: hidden; }
    video { width: 100%; height: 100%; object-fit: contain; background: #111827; }
  </style>
</head>
<body>
  <video id="player" playsinline webkit-playsinline controls preload="auto" src="${safeUri}"></video>
  <script>
    var player = document.getElementById('player');
    var lastPostedSecond = -1;
    var completedPosted = false;
    function post(payload) {
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(JSON.stringify(payload));
      }
    }
    function report(force) {
      if (!player) return;
      var seconds = Math.floor(player.currentTime || 0);
      if (!force && seconds === lastPostedSecond) return;
      lastPostedSecond = seconds;
      post({ type: 'progress', seconds: seconds });
      if (!completedPosted && seconds >= ${TRAINING_REQUIRED_SECONDS}) {
        completedPosted = true;
        post({ type: 'completed', seconds: seconds });
      }
    }
    player.addEventListener('timeupdate', function () { report(false); });
    player.addEventListener('ended', function () {
      report(true);
      if (!completedPosted) {
        completedPosted = true;
        post({ type: 'completed', seconds: Math.floor(player.currentTime || 0) });
      }
    });
    player.addEventListener('error', function () {
      post({ type: 'error' });
    });
  </script>
</body>
</html>`;
}

function KitIcon({id, size = 20, color}: {id: string; size?: number; color: string}) {
  switch (id) {
    case 'bag':    return <BagIcon size={size} color={color} />;
    case 'tshirt': return <TshirtIcon size={size} color={color} />;
    case 'id':     return <IdCardIcon size={size} color={color} />;
    case 'helmet': return <HelmetIcon size={size} color={color} />;
    default:       return <BagIcon size={size} color={color} />;
  }
}

export function ObTrainingScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const [skipped, setSkipped] = useState<Set<string>>(new Set());
  const [videoError, setVideoError] = useState('');
  const [watchedSeconds, setWatchedSeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [remoteUrl, setRemoteUrl] = useState('');
  const [useBriefing, setUseBriefing] = useState(false);
  const completingRef = useRef(false);
  const markTrainingCompleteRef = useRef<() => void>(() => undefined);

  const effectiveDone = (id: string) => !!state.obKit[id] || skipped.has(id);
  const effectiveCount = KIT_LIST.filter(k => effectiveDone(k.id)).length;
  const ready = state.obVideo && effectiveCount === KIT_LIST.length;

  useEffect(() => {
    let cancelled = false;
    void profileApi.listTrainingVideos(state.obHub ?? undefined).then(result => {
      if (cancelled) return;
      const url =
        result.ok && Array.isArray(result.data)
          ? result.data
              .map(video => String(video.url || '').trim())
              .find(value => /^https?:\/\//i.test(value))
          : '';
      if (url) setRemoteUrl(url);
      else setUseBriefing(true);
    }).catch(() => {
      if (!cancelled) setUseBriefing(true);
    });
    return () => {
      cancelled = true;
    };
  }, [state.obHub]);

  const videoUri = remoteUrl;

  const embedHtml = useMemo(
    () => (videoUri ? buildLocalVideoHtml(videoUri) : ''),
    [videoUri],
  );

  const syncTrainingProgress = async (progress = 100) => {
    const clamped = Math.max(0, Math.min(100, Math.round(progress)));
    const result = await profileApi.listTrainingVideos();
    if (result.ok && Array.isArray(result.data) && result.data.length > 0) {
      await Promise.all(
        result.data.map(v =>
          profileApi.updateTrainingProgress(v.videoId, clamped),
        ),
      );
    }
  };

  const markTrainingComplete = async () => {
    if (state.obVideo || completingRef.current) return;
    completingRef.current = true;
    setWatchedSeconds(TRAINING_REQUIRED_SECONDS);
    await syncTrainingProgress(100);
    actions.playVideo();
  };
  markTrainingCompleteRef.current = () => {
    void markTrainingComplete();
  };

  useEffect(() => {
    if (!useBriefing || state.obVideo) return;
    const started = Date.now();
    const timer = setInterval(() => {
      const seconds = Math.min(
        TRAINING_REQUIRED_SECONDS,
        Math.floor((Date.now() - started) / 1000),
      );
      setWatchedSeconds(prev => Math.max(prev, seconds));
      if (seconds >= TRAINING_REQUIRED_SECONDS) {
        clearInterval(timer);
        markTrainingCompleteRef.current();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [useBriefing, state.obVideo]);

  const onWebMessage = (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data) as {
        type?: string;
        seconds?: number;
      };
      if (data.type === 'completed') {
        void markTrainingComplete();
        return;
      }
      if (
        data.type === 'progress' &&
        typeof data.seconds === 'number' &&
        Number.isFinite(data.seconds)
      ) {
        const seconds = Math.max(0, Math.floor(data.seconds));
        setWatchedSeconds(prev => Math.max(prev, seconds));
        if (seconds >= TRAINING_REQUIRED_SECONDS) {
          void markTrainingComplete();
        } else if (seconds > 0 && seconds % 5 === 0) {
          const progress = Math.round((seconds / TRAINING_REQUIRED_SECONDS) * 100);
          void syncTrainingProgress(progress);
        }
        return;
      }
      if (data.type === 'error') {
        setRemoteUrl('');
        setUseBriefing(true);
        setVideoError('');
      }
    } catch {
      // ignore malformed messages
    }
  };

  const onContinue = async () => {
    if (!ready || submitting) return;
    setSubmitting(true);
    await syncTrainingProgress(100);
    if (!state.obVideo) actions.playVideo();
    const items = Object.keys(state.obKit).filter(k => state.obKit[k]);
    await profileApi.acknowledgeKit(items, state.obHub ?? undefined);
    setSubmitting(false);
    nav.navigate('ObReview');
  };

  const handleSkip = (id: string) => {
    const isCurrentlySkipped = skipped.has(id);
    setSkipped(prev => {
      const next = new Set(prev);
      if (isCurrentlySkipped) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
    if (isCurrentlySkipped) {
      // Undo skip: remove from obKit
      if (state.obKit[id]) actions.toggleObKit(id);
    } else {
      // Skip: ensure item is counted in obKit for acknowledgeKit
      if (!state.obKit[id]) actions.toggleObKit(id);
    }
  };

  const remaining = Math.max(0, TRAINING_REQUIRED_SECONDS - watchedSeconds);

  return (
    <ObStepLayout
      step={5}
      title="Training & kit"
      subtitle="Watch 30 seconds of training, then confirm your kit"
      onBack={() => nav.goBack()}
      footer={
        <PrimaryButton
          label={submitting ? 'Saving…' : 'Review & Submit'}
          onPress={() => void onContinue()}
          disabled={!ready || submitting}
        />
      }>
      {/* Video player */}
      <View style={styles.videoCard}>
        {embedHtml ? (
          <WebView
            source={{html: embedHtml}}
            style={styles.webview}
            scrollEnabled={false}
            allowsInlineMediaPlayback
            mediaPlaybackRequiresUserAction={false}
            javaScriptEnabled
            domStorageEnabled
            originWhitelist={['*']}
            mixedContentMode="always"
            allowFileAccess
            allowUniversalAccessFromFileURLs
            onMessage={onWebMessage}
            setSupportMultipleWindows={false}
          />
        ) : useBriefing ? (
          <View style={styles.briefing}>
            {BRIEFING.map(line => (
              <AppText key={line} style={styles.briefingLine}>
                {line}
              </AppText>
            ))}
          </View>
        ) : (
          <View style={styles.webviewFallback}>
            <AppText style={styles.watchBadge}>Loading training…</AppText>
          </View>
        )}
      </View>

      {/* Video caption & progress */}
      <View style={styles.captionRow}>
        <AppText style={styles.videoCaption}>{TRAINING_VIDEO_TITLE}</AppText>
        {state.obVideo ? (
          <View style={styles.doneBadge}>
            <CheckCircleSolidIcon size={13} color="#16a34a" />
            <AppText style={styles.doneBadgeText}>Completed</AppText>
          </View>
        ) : (
          <AppText style={styles.watchBadge}>
            {watchedSeconds > 0
              ? `${watchedSeconds}s / ${TRAINING_REQUIRED_SECONDS}s`
              : `Watch ${TRAINING_REQUIRED_SECONDS}s to unlock`}
          </AppText>
        )}
      </View>
      {!!videoError && <AppText style={styles.error}>{videoError}</AppText>}
      {!state.obVideo && (
        <AppText style={styles.hint}>
          {remaining > 0
            ? `Keep watching — ${remaining}s left to unlock Review & Submit.`
            : 'Video complete. Confirm all kit items to continue.'}
        </AppText>
      )}

      {/* Kit checklist */}
      <AppText style={styles.kitLabel}>
        Confirm you've received your kit ({effectiveCount}/{KIT_LIST.length})
      </AppText>
      <View style={styles.list}>
        {KIT_LIST.map(k => {
          const checked = !!state.obKit[k.id];
          const isSkipped = skipped.has(k.id);
          const done = checked || isSkipped;

          const iconColor = done ? (isSkipped ? colors.textMuted : '#16a34a') : colors.primary;
          const iconBg = done
            ? isSkipped
              ? 'rgba(100,116,139,.1)'
              : 'rgba(22,163,74,.1)'
            : colors.primaryTint08;
          const borderColor = done
            ? isSkipped
              ? 'rgba(100,116,139,.25)'
              : 'rgba(22,163,74,.3)'
            : colors.neutralTile;
          const bg = done
            ? isSkipped
              ? 'rgba(248,250,252,.9)'
              : colors.primaryTint06
            : colors.white;

          return (
            <Pressable
              key={k.id}
              onPress={() => {
                if (!isSkipped) actions.toggleObKit(k.id);
              }}
              style={[styles.row, {borderColor, backgroundColor: bg}]}>
              {/* Icon tile */}
              <View style={[styles.iconTile, {backgroundColor: iconBg}]}>
                <KitIcon id={k.id} size={18} color={iconColor} />
              </View>

              {/* Label */}
              <AppText
                style={[
                  styles.kitItemLabel,
                  isSkipped && styles.kitItemSkipped,
                ]}>
                {k.label}
              </AppText>

              {/* Skip link */}
              {!checked && (
                <Pressable
                  onPress={e => {
                    e.stopPropagation?.();
                    handleSkip(k.id);
                  }}
                  hitSlop={8}
                  style={styles.skipBtn}>
                  <AppText style={[styles.skipText, isSkipped && styles.skipTextActive]}>
                    {isSkipped ? 'Undo' : 'Skip'}
                  </AppText>
                </Pressable>
              )}

              {/* Checkbox (only shown when not skipped) */}
              {!isSkipped && (
                <Checkbox
                  checked={checked}
                  onToggle={() => actions.toggleObKit(k.id)}
                  boxOnly
                />
              )}
            </Pressable>
          );
        })}
      </View>
    </ObStepLayout>
  );
}

const styles = StyleSheet.create({
  videoCard: {
    height: 210,
    borderRadius: 16,
    marginTop: 4,
    overflow: 'hidden',
    backgroundColor: '#111827',
  },
  webview: {flex: 1, backgroundColor: '#111827'},
  webviewFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  briefing: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 16,
    gap: 8,
  },
  briefingLine: {
    color: '#e5e7eb',
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  captionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 10,
  },
  videoCaption: {flex: 1, fontWeight: '700', fontSize: 13, color: colors.textSecondary},
  doneBadge: {flexDirection: 'row', alignItems: 'center', gap: 5},
  doneBadgeText: {fontWeight: '700', fontSize: 12, color: '#16a34a'},
  watchBadge: {fontWeight: '700', fontSize: 12, color: colors.textSecondary},
  hint: {
    fontWeight: '500',
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 6,
    lineHeight: 17,
  },
  error: {fontWeight: '600', fontSize: 12, color: colors.danger, marginTop: 8},
  kitLabel: {
    fontWeight: '700',
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 22,
    marginBottom: 10,
  },
  list: {gap: 8},
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  iconTile: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kitItemLabel: {flex: 1, fontWeight: '600', fontSize: 13, color: colors.ink},
  kitItemSkipped: {color: colors.textMuted, textDecorationLine: 'line-through'},
  skipBtn: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.neutralTile,
    backgroundColor: colors.fieldBg2,
  },
  skipText: {fontWeight: '600', fontSize: 11, color: colors.textMuted},
  skipTextActive: {color: colors.primary},
});
