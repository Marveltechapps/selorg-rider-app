import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  DeviceEventEmitter,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {AppText} from '../../components/common/AppText';
import {BackArrowIcon, PhoneIcon, SendIcon} from '../../components/common/Icons';
import {useRider} from '../../store/RiderContext';
import {activeOrder} from '../../store/selectors';
import {useMaskedCall} from '../../hooks/useMaskedCall';
import {
  appendOrderChat,
  loadOrderChat,
  sendOrderChat,
  type OrderChatMessage,
} from '../../services/orderChat';
import type {RootStackParamList} from '../../types/navigation';
import {colors, FONT_FAMILY} from '../../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'OrderChat'>;

export function OrderChatScreen({navigation, route}: Props) {
  const {state} = useRider();
  const a = activeOrder(state);
  const orderId = route.params.orderId || a?.id || '';
  const customerName =
    a?.customerName || route.params.customerName || 'Customer';
  const {callState, requestCall} = useMaskedCall();
  const scrollRef = useRef<ScrollView>(null);
  const [messages, setMessages] = useState<OrderChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const refresh = useCallback(async () => {
    if (!orderId) {
      return;
    }
    const list = await loadOrderChat(orderId, customerName);
    setMessages(list);
  }, [orderId, customerName]);

  useEffect(() => {
    void refresh();
    const iv = setInterval(() => {
      void refresh();
    }, 4000);
    return () => clearInterval(iv);
  }, [refresh]);

  useEffect(() => {
    const t = setTimeout(
      () => scrollRef.current?.scrollToEnd({animated: true}),
      80,
    );
    return () => clearTimeout(t);
  }, [messages.length]);

  // Real-time: customer message arrives via Socket.IO → DeviceEventEmitter
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(
      'delivery:chat_message',
      (raw: {messageId: string; senderType: string; body: string; createdAt: string; orderId: string; orderIds?: string[]}) => {
        const ids = [raw.orderId, ...(raw.orderIds ?? [])].filter(Boolean);
        if (!ids.includes(orderId) || raw.senderType === 'rider') {
          return;
        }
        const incoming: OrderChatMessage = {
          id: raw.messageId,
          me: false,
          text: raw.body,
          sender: raw.senderType === 'admin' ? 'Support' : 'Customer',
          createdAt: raw.createdAt,
        };
        setMessages(prev =>
          prev.find(m => m.id === incoming.id) ? prev : [...prev, incoming],
        );
      },
    );
    return () => sub.remove();
  }, [orderId]);

  const onSend = useCallback(async () => {
    const text = input.trim();
    if (!text || !orderId || sending) {
      return;
    }
    setSending(true);
    setInput('');
    const result = await sendOrderChat(orderId, text, customerName);
    setMessages(result.messages);
    if (result.autoReply) {
      setTimeout(async () => {
        const next = await appendOrderChat(orderId, result.autoReply!);
        setMessages(next);
      }, 900);
    }
    setSending(false);
  }, [input, orderId, customerName, sending]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={10}>
          <BackArrowIcon size={20} color={colors.textSecondary} />
        </Pressable>
        <View style={styles.headerText}>
          <AppText style={styles.headerTitle}>{customerName}</AppText>
          <AppText style={styles.headerSub}>
            {[a?.num, a?.customerMaskedPhone, 'Delivery chat']
              .filter(Boolean)
              .join(' · ')}
          </AppText>
        </View>
        <Pressable
          onPress={() => void requestCall(orderId)}
          disabled={callState === 'connecting'}
          style={styles.headerCall}
          hitSlop={8}>
          <PhoneIcon size={18} color={callState === 'connecting' ? colors.textFaint : colors.primaryText} />
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}>
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={styles.thread}
          keyboardShouldPersistTaps="handled">
          {messages.map(m => (
            <View
              key={m.id}
              style={[
                styles.bubbleRow,
                {justifyContent: m.me ? 'flex-end' : 'flex-start'},
              ]}>
              <View
                style={[
                  styles.bubble,
                  m.me ? styles.bubbleMe : styles.bubbleThem,
                ]}>
                {!m.me && (
                  <AppText style={styles.sender}>{m.sender}</AppText>
                )}
                <AppText
                  style={[
                    styles.bubbleText,
                    {color: m.me ? colors.onPrimary : colors.ink},
                  ]}>
                  {m.text}
                </AppText>
              </View>
            </View>
          ))}
        </ScrollView>

        <View style={styles.inputRow}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Message the customer…"
            placeholderTextColor={colors.textFaint}
            style={styles.input}
            returnKeyType="send"
            onSubmitEditing={() => {
              void onSend();
            }}
          />
          <Pressable
            onPress={() => {
              void onSend();
            }}
            style={[
              styles.sendBtn,
              (!input.trim() || sending) && styles.sendBtnOff,
            ]}
            disabled={!input.trim() || sending}>
            <SendIcon size={18} color={colors.onPrimary} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.screen},
  flex: {flex: 1},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  headerText: {flex: 1},
  headerTitle: {fontWeight: '800', fontSize: 16, color: colors.inkStrong},
  headerSub: {fontWeight: '400', fontSize: 11, color: colors.primaryText},
  headerCall: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thread: {padding: 16, gap: 10, paddingBottom: 20},
  bubbleRow: {flexDirection: 'row'},
  bubble: {
    maxWidth: '78%',
    paddingVertical: 10,
    paddingHorizontal: 13,
    borderRadius: 14,
  },
  bubbleMe: {backgroundColor: colors.primary, borderBottomRightRadius: 4},
  bubbleThem: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.neutralTile,
    borderBottomLeftRadius: 4,
  },
  sender: {fontWeight: '700', fontSize: 10, color: colors.primaryText, marginBottom: 2},
  bubbleText: {fontWeight: '400', fontSize: 13, lineHeight: 19},
  inputRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingVertical: 12,
    paddingHorizontal: 16,
    fontFamily: FONT_FAMILY,
    fontSize: 14,
    color: colors.ink,
    backgroundColor: colors.fieldBg,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnOff: {opacity: 0.45},
});
