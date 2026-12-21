import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  Alert,
  DeviceEventEmitter,
  KeyboardAvoidingView,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {AppText} from '../../components/common/AppText';
import {BackArrowIcon, SendIcon, PhoneIcon, MailIcon, ChatIcon as ChatBubbleIcon} from '../../components/common/Icons';
import {Banner} from '../../components/feedback/Banner';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {useAppConfig} from '../../hooks/useAppConfig';
import {configApi, supportApi} from '../../services/api';
import {applyRemoteConfig, configQueryParams} from '../../config/appConfig';
import type {Faq} from '../../types';
import type {SupportTicketDto} from '../../types/api';
import {colors, radius, shadow, FONT_FAMILY} from '../../theme';
import {useT} from '../../i18n';
import {brand} from '../../brand';

const TICKET_CATEGORIES: Array<{
  id: 'payment' | 'order' | 'account' | 'app' | 'other';
  label: string;
}> = [
  {id: 'order', label: 'Order'},
  {id: 'payment', label: 'Payment'},
  {id: 'account', label: 'Account'},
  {id: 'app', label: 'App'},
  {id: 'other', label: 'Other'},
];

export function SupportScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const cfg = useAppConfig();
  const tr = useT();
  const scrollRef = useRef<ScrollView>(null);
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [faqError, setFaqError] = useState('');
  const [tickets, setTickets] = useState<SupportTicketDto[]>([]);
  const [ticketError, setTicketError] = useState('');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [ticketCategory, setTicketCategory] = useState<
    'payment' | 'order' | 'account' | 'app' | 'other'
  >('other');
  const [ticketBusy, setTicketBusy] = useState(false);
  const [chatSending, setChatSending] = useState(false);
  const [chatError, setChatError] = useState('');

  const chatOnline = cfg.supportChatOnline;
  const chatOfflineHint = `Offline · ${cfg.supportChatHours} IST`;

  useEffect(() => {
    const {platform, appVersion} = configQueryParams();
    void configApi.getConfig(platform, appVersion).then(res => {
      if (res.ok) {
        applyRemoteConfig(res.data);
      }
    });
  }, []);

  useEffect(() => {
    (async () => {
      const result = await supportApi.getFaqs();
      if (result.ok && result.data) {
        const list = Array.isArray(result.data)
          ? result.data
          : result.data.faqs;
        setFaqs(
          Array.isArray(list) ? list.map(f => ({q: f.q, a: f.a})) : [],
        );
        setFaqError('');
        return;
      }
      setFaqs([]);
      setFaqError(result.error || 'Help articles are unavailable right now.');
    })();
  }, []);

  const loadTickets = useCallback(async () => {
    const result = await supportApi.listTickets();
    if (!result.ok) {
      setTickets([]);
      setTicketError(result.error || 'Could not load tickets');
      return;
    }
    setTickets(Array.isArray(result.data) ? result.data : []);
    setTicketError('');
  }, []);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  const loadChat = useCallback(async () => {
    const result = await supportApi.getChatMessages();
    if (result.ok && result.data?.messages) {
      actions.patch({
        chat: result.data.messages.map(m => ({
          me: m.me,
          text: m.text,
        })),
      });
    }
  }, [actions]);

  useEffect(() => {
    if (state.contactVia !== 'chat') {
      return;
    }
    void loadChat();
    const iv = setInterval(() => {
      void loadChat();
    }, 4000);
    const sub = DeviceEventEmitter.addListener('support:chat_message', () => {
      void loadChat();
    });
    return () => {
      clearInterval(iv);
      sub.remove();
    };
  }, [state.contactVia, loadChat]);

  const openSupportCall = useCallback(async () => {
    actions.setContactVia('call');
    const digits = cfg.supportPhone.replace(/[^\d+]/g, '');
    try {
      await Linking.openURL(`tel:${digits}`);
    } catch {
      Alert.alert('Call support', `Unable to place a call. Dial ${cfg.supportPhone}`);
    }
  }, [actions, cfg.supportPhone]);

  const openSupportEmail = useCallback(async () => {
    actions.setContactVia('email');
    const subject = encodeURIComponent('Rider App Support');
    const body = encodeURIComponent(
      `Hi ${brand.displayName} Support,\n\nI need help with:\n\n`,
    );
    try {
      await Linking.openURL(
        `mailto:${cfg.supportEmail}?subject=${subject}&body=${body}`,
      );
    } catch {
      Alert.alert(
        'Email support',
        `Unable to open mail. Write to ${cfg.supportEmail}`,
      );
    }
  }, [actions, cfg.supportEmail]);

  const channels = [
    {
      id: 'call' as const,
      icon: <PhoneIcon size={18} color={colors.primary} />,
      bg: colors.primaryTint,
      label: tr('support.call'),
      hint: cfg.supportHours || '24×7',
      hintColor: colors.textFaint,
      onPress: () => {
        void openSupportCall();
      },
    },
    {
      id: 'email' as const,
      icon: <MailIcon size={18} color={colors.info} />,
      bg: colors.infoBg,
      label: tr('support.email'),
      hint: `~${cfg.supportEmailSlaHours} hrs`,
      hintColor: colors.textFaint,
      onPress: () => {
        void openSupportEmail();
      },
    },
    {
      id: 'chat' as const,
      icon: <ChatBubbleIcon size={18} color={colors.primary} />,
      bg: colors.purpleChipBg,
      label: tr('support.chat'),
      hint: chatOnline ? '● Online' : chatOfflineHint,
      hintColor: chatOnline ? colors.primary : colors.textFaint,
      onPress: () => {
        actions.setContactVia('chat');
        setChatError('');
      },
    },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => nav.goBack()} hitSlop={10}>
          <BackArrowIcon size={20} color={colors.textSecondary} />
        </Pressable>
        <View>
          <AppText style={styles.headerTitle}>{tr('support.title')}</AppText>
          <AppText style={[styles.online, !chatOnline && styles.offline]}>
            {chatOnline ? '● Support online' : `○ Chat offline · ${cfg.supportChatHours} IST`}
          </AppText>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        // Android 15+ enforces edge-to-edge at targetSdk 35+, so adjustResize
        // no longer lifts the input above the keyboard. Pad on both platforms.
        behavior="padding"
        keyboardVerticalOffset={0}>
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled">
          <View style={styles.channels}>
            {channels.map(c => (
              <Pressable key={c.id} onPress={c.onPress} style={styles.channel}>
                <View style={[styles.channelIconTile, {backgroundColor: c.bg}]}>
                  {c.icon}
                </View>
                <AppText style={styles.channelLabel}>{c.label}</AppText>
                <AppText style={[styles.channelHint, {color: c.hintColor}]}>
                  {c.hint}
                </AppText>
              </Pressable>
            ))}
          </View>

          {!!state.contactVia && (
            <Banner
              tone="success"
              icon={
                state.contactVia === 'call'
                  ? <PhoneIcon size={14} color={colors.primary} />
                  : state.contactVia === 'email'
                  ? <MailIcon size={14} color={colors.info} />
                  : <ChatBubbleIcon size={14} color={colors.primary} />
              }
              text={
                state.contactVia === 'call'
                  ? `Rider helpline ${cfg.supportPhone}`
                  : state.contactVia === 'email'
                  ? `Email ${cfg.supportEmail}`
                  : chatOnline
                  ? 'Live chat is below — an agent will reply shortly.'
                  : 'Chat is offline right now — leave a message and we will reply when back.'
              }
              style={styles.note}
            />
          )}

          {state.contactVia === 'chat' && (
            <View style={styles.chat}>
              {state.chat.length === 0 && (
                <AppText style={styles.chatEmpty}>
                  No messages yet. Type below and press send. A support agent will reply here.
                </AppText>
              )}
              {!!chatError && (
                <AppText style={styles.ticketErr}>{chatError}</AppText>
              )}
              {state.chat.map((m, i) => (
                <View
                  key={i}
                  style={[
                    styles.bubbleRow,
                    {justifyContent: m.me ? 'flex-end' : 'flex-start'},
                  ]}>
                  <View
                    style={[
                      styles.bubble,
                      m.me ? styles.bubbleMe : styles.bubbleThem,
                    ]}>
                    <AppText
                      style={[
                        styles.bubbleText,
                        {color: m.me ? colors.white : colors.ink},
                      ]}>
                      {m.text}
                    </AppText>
                  </View>
                </View>
              ))}
            </View>
          )}
          <AppText style={styles.quickHelp}>{tr('support.tickets')}</AppText>
          <View style={styles.ticketForm}>
            <TextInput
              value={ticketSubject}
              onChangeText={setTicketSubject}
              placeholder="Subject (min 3 characters)"
              placeholderTextColor={colors.textFaint}
              style={styles.ticketInput}
            />
            <View style={styles.catRow}>
              {TICKET_CATEGORIES.map(c => (
                <Pressable
                  key={c.id}
                  onPress={() => setTicketCategory(c.id)}
                  style={[
                    styles.catChip,
                    ticketCategory === c.id && styles.catChipOn,
                  ]}>
                  <AppText
                    style={[
                      styles.catChipText,
                      ticketCategory === c.id && styles.catChipTextOn,
                    ]}>
                    {c.label}
                  </AppText>
                </Pressable>
              ))}
            </View>
            <TextInput
              value={ticketMessage}
              onChangeText={setTicketMessage}
              placeholder="Describe the issue"
              placeholderTextColor={colors.textFaint}
              multiline
              style={[styles.ticketInput, styles.ticketArea]}
            />
            {!!ticketError && (
              <AppText style={styles.ticketErr}>{ticketError}</AppText>
            )}
            <PrimaryButton
              label={ticketBusy ? 'Submitting…' : 'Create ticket'}
              disabled={ticketBusy}
              height={44}
              onPress={async () => {
                const subject = ticketSubject.trim();
                const message = ticketMessage.trim();
                if (subject.length < 3 || !message) {
                  setTicketError('Enter a subject and a message.');
                  return;
                }
                setTicketBusy(true);
                setTicketError('');
                const result = await supportApi.createTicket({
                  subject,
                  message,
                  category: ticketCategory,
                });
                setTicketBusy(false);
                if (!result.ok) {
                  setTicketError(result.error || 'Could not create ticket');
                  return;
                }
                setTicketSubject('');
                setTicketMessage('');
                await loadTickets();
              }}
            />
          </View>
          {tickets.length === 0 && !ticketError ? (
            <AppText style={styles.faqA}>No support tickets yet</AppText>
          ) : (
            <View style={styles.ticketList}>
              {tickets.map(t => (
                <View key={t.id} style={styles.ticketRow}>
                  <View style={styles.flex}>
                    <AppText style={styles.faqQ}>
                      {t.ticketNumber || t.id} · {t.subject}
                    </AppText>
                    <AppText style={styles.faqA}>
                      {(t.status || 'open').replace(/_/g, ' ')}
                      {t.category ? ` · ${t.category}` : ''}
                    </AppText>
                  </View>
                  {!!t.unreadCount && (
                    <AppText style={styles.unread}>{t.unreadCount}</AppText>
                  )}
                </View>
              ))}
            </View>
          )}

          <AppText style={styles.quickHelp}>{tr('support.quickHelp')}</AppText>
          <View style={styles.faqList}>
            {faqError ? (
              <AppText style={styles.faqA}>{faqError}</AppText>
            ) : faqs.length === 0 ? (
              <AppText style={styles.faqA}>No help articles yet</AppText>
            ) : (
              faqs.map(f => (
                <View key={f.q} style={styles.faq}>
                  <AppText style={styles.faqQ}>{f.q}</AppText>
                  <AppText style={styles.faqA}>{f.a}</AppText>
                </View>
              ))
            )}
          </View>

        </ScrollView>

        {state.contactVia === 'chat' && (
          <View style={styles.inputRow}>
            <TextInput
              value={state.chatInput}
              onChangeText={actions.setChatInput}
              placeholder="Type your message..."
              placeholderTextColor={colors.textFaint}
              maxLength={2000}
              style={styles.input}
            />
            <Pressable
              disabled={chatSending || !state.chatInput.trim()}
              onPress={async () => {
                setChatSending(true);
                setChatError('');
                const err = await actions.sendChat();
                setChatSending(false);
                if (err) {
                  setChatError(err);
                }
              }}
              style={[
                styles.sendBtn,
                (chatSending || !state.chatInput.trim()) && styles.sendBtnOff,
              ]}>
              <SendIcon size={18} />
            </Pressable>
          </View>
        )}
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
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  headerTitle: {fontWeight: '800', fontSize: 17, color: colors.inkStrong},
  online: {fontWeight: '400', fontSize: 11, color: colors.primary},
  offline: {color: colors.textFaint},
  scroll: {padding: 20, paddingBottom: 16},
  channels: {flexDirection: 'row', gap: 10},
  channelIconTile: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  channel: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    paddingVertical: 16,
    paddingHorizontal: 8,
    ...shadow('sm'),
  },
  channelLabel: {
    fontWeight: '700',
    fontSize: 12,
    color: colors.ink,
    marginTop: 8,
  },
  channelHint: {fontWeight: '400', fontSize: 10, marginTop: 1},
  note: {marginTop: 12},
  ticketForm: {gap: 10},
  ticketInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingVertical: 12,
    paddingHorizontal: 14,
    fontFamily: FONT_FAMILY,
    fontSize: 14,
    color: colors.ink,
    backgroundColor: colors.fieldBg,
  },
  ticketArea: {minHeight: 88, textAlignVertical: 'top'},
  catRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  catChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: colors.white,
  },
  catChipOn: {borderColor: colors.primary, backgroundColor: colors.primaryTint},
  catChipText: {fontWeight: '600', fontSize: 12, color: colors.textMuted},
  catChipTextOn: {color: colors.primary},
  ticketErr: {fontWeight: '600', fontSize: 12, color: colors.danger},
  ticketList: {gap: 8, marginTop: 8},
  ticketRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: 12,
  },
  unread: {fontWeight: '800', fontSize: 12, color: colors.primary},
  quickHelp: {
    fontWeight: '700',
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 18,
    marginBottom: 10,
  },
  faqList: {gap: 8},
  faq: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: 12,
  },
  faqQ: {fontWeight: '600', fontSize: 13, color: colors.ink},
  faqA: {
    fontWeight: '400',
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  chat: {gap: 10, marginTop: 16, marginBottom: 8},
  chatEmpty: {fontSize: 13, color: colors.textFaint, textAlign: 'center', paddingVertical: 12},
  sendBtnOff: {opacity: 0.5},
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
});
