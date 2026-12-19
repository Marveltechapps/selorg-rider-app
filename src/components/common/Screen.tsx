import React from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ScrollViewProps,
  StatusBar,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import {SafeAreaView, Edge} from 'react-native-safe-area-context';
import {useScreenEnter} from '../../hooks/useScreenEnter';
import {colors} from '../../theme';

interface ScreenProps {
  children: React.ReactNode;
  /** wrap content in a ScrollView (default true) */
  scroll?: boolean;
  /** background colour of the screen (default off-white surface) */
  background?: string;
  /** status-bar content colour */
  statusBarStyle?: 'light-content' | 'dark-content';
  /** disable the fade+rise enter animation */
  noAnim?: boolean;
  contentContainerStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
  edges?: Edge[];
  scrollProps?: ScrollViewProps;
  /** Keep fields above the keyboard. On by default for form and list screens. */
  keyboard?: boolean;
  /** Center a readable column on tablets. Maps that are not wrapped in Screen stay full-bleed. */
  constrain?: boolean;
}

/**
 * Common screen wrapper: SafeAreaView + status-bar tint + optional scroll +
 * the `.selscreen` enter animation.
 */
export function Screen({
  children,
  scroll = true,
  background = colors.screen,
  statusBarStyle = 'dark-content',
  noAnim = false,
  contentContainerStyle,
  style,
  edges = ['top'],
  scrollProps,
  keyboard = true,
  constrain = true,
}: ScreenProps) {
  const enter = useScreenEnter();
  const animStyle = noAnim ? undefined : enter;
  const resolvedEdges = Array.from(new Set([...edges, 'left', 'right'])) as Edge[];
  // `constrain` stays in the props so existing screens compile. It no longer
  // centers a max-width column — that left an empty band on tablets.
  const frame: StyleProp<ViewStyle> = constrain ? styles.stretch : styles.stretch;

  const body = scroll ? (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={[styles.stretch, frame, contentContainerStyle]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      {...scrollProps}>
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.flex, frame, contentContainerStyle]}>{children}</View>
  );

  const framed = keyboard ? (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
      keyboardVerticalOffset={0}>
      {body}
    </KeyboardAvoidingView>
  ) : (
    body
  );

  return (
    <SafeAreaView
      style={[styles.flex, {backgroundColor: background}, style]}
      edges={resolvedEdges}>
      <StatusBar
        barStyle={statusBarStyle}
        backgroundColor={background}
        translucent={false}
      />
      <Animated.View style={[styles.flex, animStyle]}>{framed}</Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {flex: 1},
  stretch: {width: '100%', flexGrow: 1, alignSelf: 'stretch'},
});
