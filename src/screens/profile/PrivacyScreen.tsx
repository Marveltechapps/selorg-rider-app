import React, {useCallback, useRef} from 'react';
import {ActivityIndicator, StyleSheet, View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {openLegalPage} from '../../constants/legal';
import {colors} from '../../theme';

/**
 * Legacy route — opens the published webapp Privacy page and returns.
 * Prefer Settings → Privacy Policy (openLegalPage) for new entry points.
 */
export function PrivacyScreen() {
  const nav = useAppNavigation();
  const opened = useRef(false);

  useFocusEffect(
    useCallback(() => {
      if (opened.current) {
        return;
      }
      opened.current = true;
      void openLegalPage('privacy').finally(() => {
        if (nav.canGoBack()) {
          nav.goBack();
        }
      });
      return () => {
        opened.current = false;
      };
    }, [nav]),
  );

  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
});
