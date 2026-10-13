import React, {useMemo, useRef, useState} from 'react';
import {ActivityIndicator, Modal, Pressable, StyleSheet, View} from 'react-native';
import {WebView, type WebViewMessageEvent} from 'react-native-webview';
import {AppText} from '../common/AppText';
import type {FloatDepositSessionDto} from '../../types/api';
import {colors} from '../../theme';
import {JQUERY_SOURCE} from './jquerySource';

type Props = {
  session: FloatDepositSessionDto;
  onResult: (response: unknown) => void;
  onReturn: () => void;
  onClose: () => void;
};

const BOOT_TIMEOUT_MS = 20000;

function checkoutHtml(session: FloatDepositSessionDto): string {
  const payload = JSON.stringify(session.sessionPayload).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>html,body{margin:0;background:#fff;font-family:sans-serif}</style>
</head>
<body>
<script>
  function post(msg) {
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(msg));
  }
  function loadScript(urls, done, fail) {
    var url = urls[0];
    if (!url) { fail(); return; }
    var s = document.createElement('script');
    s.src = url;
    s.onload = done;
    s.onerror = function() { loadScript(urls.slice(1), done, fail); };
    document.head.appendChild(s);
  }
  var JQUERY_URLS = [
    'https://code.jquery.com/jquery-3.7.1.min.js',
    'https://ajax.googleapis.com/ajax/libs/jquery/3.7.1/jquery.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/jquery/3.7.1/jquery.min.js'
  ];
  var CHECKOUT_URLS = ['https://www.paynimo.com/paynimocheckout/server/lib/checkout.js'];
</script>
<script>
  var payload = ${payload};
  payload.features = Object.assign({}, payload.features, {
    enableAbortResponse: true,
    enableMerTxnDetails: true,
    showLoader: true,
    enableExpressPay: false,
    enableInstrumentDeRegistration: false,
    enableNewWindowFlow: true,
    enableTopWindowRedirection: false,
    singleBankForceRedirect: false
  });
  payload.consumerData = payload.consumerData || {};
  payload.consumerData.responseHandler = function(res) {
    var txn = res && res.paymentMethod && res.paymentMethod.paymentTransaction;
    var code = txn && txn.statusCode;
    if (!code && !(res && res.msg)) return;
    post({ type: 'result', response: res });
  };
  var bootDeadline = Date.now() + ${BOOT_TIMEOUT_MS};
  function boot() {
    if (window.$ && window.$.pnCheckout) {
      window.$.pnCheckout(payload);
      post({ type: 'ready' });
      return;
    }
    if (Date.now() > bootDeadline) {
      post({ type: 'load_error', reason: 'timeout' });
      return;
    }
    setTimeout(boot, 250);
  }
  function loadCheckout() {
    loadScript(CHECKOUT_URLS, boot, function() { post({ type: 'load_error', reason: 'checkout' }); });
  }
  if (window.jQuery) {
    loadCheckout();
  } else {
    loadScript(JQUERY_URLS, loadCheckout, function() { post({ type: 'load_error', reason: 'jquery' }); });
  }
</script>
</body>
</html>`;
}

/** Hosted Worldline/Paynimo checkout for a rider floating-cash deposit. */
export function PaynimoCheckout({session, onResult, onReturn, onClose}: Props) {
  const html = useMemo(() => checkoutHtml(session), [session]);
  const handled = useRef(false);
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);

  function finish(response: unknown) {
    if (handled.current) {return;}
    handled.current = true;
    onResult(response);
  }

  function failLoad() {
    if (handled.current) {return;}
    setLoadError(
      'Could not load the Worldline payment page. Check your internet connection and try again. No money has been deducted.',
    );
  }

  function retry() {
    setLoadError('');
    setAttempt(n => n + 1);
  }

  function onMessage(event: WebViewMessageEvent) {
    try {
      const message = JSON.parse(event.nativeEvent.data) as {type?: string; response?: unknown};
      if (message.type === 'result') {finish(message.response ?? {});}
      else if (message.type === 'load_error') {failLoad();}
    } catch {
      // Ignore script noise that is not a checkout result.
    }
  }

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={styles.header}>
        <AppText style={styles.title}>Pay Worldline</AppText>
        <Pressable onPress={onClose} hitSlop={12}>
          <AppText style={styles.close}>Close</AppText>
        </Pressable>
      </View>
      {loadError ? (
        <View style={styles.errorBox}>
          <AppText style={styles.errorTitle}>Payment page unavailable</AppText>
          <AppText style={styles.errorText}>{loadError}</AppText>
          <Pressable onPress={retry} style={styles.retryBtn}>
            <AppText style={styles.retryText}>Retry</AppText>
          </Pressable>
          <Pressable onPress={onClose} hitSlop={8}>
            <AppText style={styles.close}>Cancel</AppText>
          </Pressable>
        </View>
      ) : (
      <WebView
        key={attempt}
        source={{html, baseUrl: 'https://www.paynimo.com/'}}
        injectedJavaScriptBeforeContentLoaded={`${JQUERY_SOURCE};true;`}
        onError={failLoad}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        setSupportMultipleWindows={false}
        startInLoadingState
        renderLoading={() => (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.primaryText} />
          </View>
        )}
        onMessage={onMessage}
        onNavigationStateChange={nav => {
          const url = nav.url || '';
          if (url.includes('paynimo_bridge') || url.includes('/worldline/return')) {
            if (handled.current) {return;}
            handled.current = true;
            onReturn();
          }
        }}
      />
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingTop: 48,
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {fontWeight: '800', fontSize: 16, color: colors.inkStrong},
  close: {fontWeight: '700', fontSize: 14, color: colors.primaryText},
  loading: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  errorBox: {flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12},
  errorTitle: {fontWeight: '800', fontSize: 16, color: colors.inkStrong},
  errorText: {fontSize: 13, color: colors.textMuted, textAlign: 'center', lineHeight: 19},
  retryBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 32,
    marginTop: 4,
  },
  retryText: {fontWeight: '700', fontSize: 14, color: colors.onPrimary},
});
