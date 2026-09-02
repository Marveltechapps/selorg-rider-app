import React, {useRef} from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {AppText} from '../../components/common/AppText';
import {EmojiIcon} from '../../components/common/EmojiIcon';
import {SendIcon} from '../../components/common/Icons';
import {Banner} from '../../components/feedback/Banner';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {FAQS, contactNote} from '../../mock';
import {colors, radius, shadow, FONT_FAMILY} from '../../theme';

export function SupportScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const scrollRef = useRef<ScrollView>(null);

  const channels = [
    {
      id: 'call' as const,
      icon: '📞',
      bg: colors.primaryTint,
      label: 'Call',
      hint: '24×7',
      hintColor: colors.textFaint,
      onPress: () => actions.setContactVia('call'),
    },
    {
      id: 'email' as const,
      icon: '✉️',
      bg: colors.infoBg,
      label: 'Email',
      hint: '~4 hrs',
      hintColor: colors.textFaint,
      onPress: () => actions.setContactVia('email'),
    },
    {
      id: 'chat' as const,
      icon: '💬',
      bg: colors.purpleChipBg,
      label: 'Live Chat',
      hint: '● Online',
      hintColor: colors.primary,
      onPress: () => {
        actions.setContactVia('chat');
        setTimeout(() => scrollRef.current?.scrollToEnd({animated: true}), 100);
      },
    },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => nav.goBack()} hitSlop={10}>
          <AppText style={styles.back}>‹</AppText>
        </Pressable>
        <View>
          <AppText style={styles.headerTitle}>Help & Support</AppText>
          <AppText style={styles.online}>● Support online</AppText>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}>
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled">
          <View style={styles.channels}>
            {channels.map(c => (
              <Pressable key={c.id} onPress={c.onPress} style={styles.channel}>
                <EmojiIcon
                  glyph={c.icon}
                  size={18}
                  tile={{size: 42, radius: 13, bg: c.bg}}
                />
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
                  ? '📞'
                  : state.contactVia === 'email'
                  ? '✉️'
                  : '💬'
              }
              text={contactNote(state.contactVia)}
              style={styles.note}
            />
          )}

          <AppText style={styles.quickHelp}>Quick help</AppText>
          <View style={styles.faqList}>
            {FAQS.map(f => (
              <View key={f.q} style={styles.faq}>
                <AppText style={styles.faqQ}>{f.q}</AppText>
                <AppText style={styles.faqA}>{f.a}</AppText>
              </View>
            ))}
          </View>

          <View style={styles.chat}>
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
        </ScrollView>

        <View style={styles.inputRow}>
          <TextInput
            value={state.chatInput}
            onChangeText={actions.setChatInput}
            placeholder="Type your message..."
            placeholderTextColor={colors.textFaint}
            style={styles.input}
          />
          <Pressable
            onPress={() => {
              actions.sendChat();
              setTimeout(
                () => scrollRef.current?.scrollToEnd({animated: true}),
                100,
              );
            }}
            style={styles.sendBtn}>
            <SendIcon size={18} />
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
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  back: {fontWeight: '700', fontSize: 22, color: colors.textSecondary},
  headerTitle: {fontWeight: '800', fontSize: 17, color: colors.inkStrong},
  online: {fontWeight: '400', fontSize: 11, color: colors.primary},
  scroll: {padding: 20, paddingBottom: 16},
  channels: {flexDirection: 'row', gap: 10},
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
  chat: {gap: 10, marginTop: 16},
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
