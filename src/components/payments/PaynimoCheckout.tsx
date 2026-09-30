import React, {useMemo, useRef} from 'react';
import {ActivityIndicator, Modal, Pressable, StyleSheet, View} from 'react-native';
import {WebView, type WebViewMessageEvent} from 'react-native-webview';
import {AppText} from '../common/AppText';
import type {FloatDepositSessionDto} from '../../types/api';
import {colors} from '../../theme';

type Props = {
  session: FloatDepositSessionDto;
  onResult: (response: unknown) => void;
  onReturn: () => void;
  onClose: () => void;
};

function checkoutHtml(session: FloatDepositSessionDto): string {
  const payload = JSON.stringify(session.sessionPayload).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>html,body{margin:0;background:#fff;font-family:sans-serif}</style>
</head>
<body>
<script src="https://code.jquery.com/jquery-3.7.1.min.js"></script>
<script src="https://www.paynimo.com/paynimocheckout/server/lib/checkout.js"></script>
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
    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'result', response: res }));
    }
  };
  function boot() {
    if (window.$ && window.$.pnCheckout) {
      window.$.pnCheckout(payload);
      return;
    }
    setTimeout(boot, 250);
  }
  boot();
</script>
</body>
</html>`;
}

/** Hosted Worldline/Paynimo checkout for a rider floating-cash deposit. */
export function PaynimoCheckout({session, onResult, onReturn, onClose}: Props) {
  const html = useMemo(() => checkoutHtml(session), [session]);
  const handled = useRef(false);

  function finish(response: unknown) {
    if (handled.current) return;
    handled.current = true;
    onResult(response);
  }

  function onMessage(event: WebViewMessageEvent) {
    try {
      const message = JSON.parse(event.nativeEvent.data) as {type?: string; response?: unknown};
      if (message.type === 'result') finish(message.response ?? {});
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
      <WebView
        source={{html, baseUrl: 'https://www.paynimo.com/'}}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        setSupportMultipleWindows={false}
        startInLoadingState
        renderLoading={() => (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.primary} />
          </View>
        )}
        onMessage={onMessage}
        onNavigationStateChange={nav => {
          const url = nav.url || '';
          if (url.includes('paynimo_bridge') || url.includes('/worldline/return')) {
            if (handled.current) return;
            handled.current = true;
            onReturn();
          }
        }}
      />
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
  close: {fontWeight: '700', fontSize: 14, color: colors.primary},
  loading: {flex: 1, alignItems: 'center', justifyContent: 'center'},
});
