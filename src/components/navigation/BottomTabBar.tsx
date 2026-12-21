import React, {useEffect, useRef} from 'react';
import {Animated, Pressable, StyleSheet, View} from 'react-native';
import {useResponsiveLayout} from '../../hooks/useResponsiveLayout';
import {tabBarSideInset} from '../../utils/responsiveLayout';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {BottomTabBarProps} from '@react-navigation/bottom-tabs';
import {AppText} from '../common/AppText';
import {
  BarChartIcon,
  BoxIcon,
  ClockIcon,
  HomeIcon,
  UserIcon,
} from '../common/Icons';
import {colors, shadow} from '../../theme';
import {useT, type TranslationKey} from '../../i18n';

const ICONS: Record<
  string,
  React.ComponentType<{size?: number; color?: string}>
> = {
  Home: HomeIcon,
  Orders: BoxIcon,
  Earnings: BarChartIcon,
  History: ClockIcon,
  Profile: UserIcon,
};

function TabItem({
  route,
  focused,
  onPress,
}: {
  route: {key: string; name: string};
  focused: boolean;
  onPress: () => void;
}) {
  const t = useT();
  const scale = useRef(new Animated.Value(1)).current;
  const bgAnim = useRef(new Animated.Value(focused ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(bgAnim, {
      toValue: focused ? 1 : 0,
      useNativeDriver: false,
      speed: 20,
      bounciness: 6,
    }).start();
  }, [focused, bgAnim]);

  const handlePress = () => {
    Animated.sequence([
      Animated.spring(scale, {
        toValue: 0.82,
        useNativeDriver: true,
        speed: 40,
        bounciness: 0,
      }),
      Animated.spring(scale, {
        toValue: 1,
        useNativeDriver: true,
        speed: 18,
        bounciness: 10,
      }),
    ]).start();
    onPress();
  };

  const Icon = ICONS[route.name] || HomeIcon;
  const animatedBg = bgAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['rgba(0,0,0,0)', colors.primaryFill],
  });

  return (
    <Pressable key={route.key} onPress={handlePress} style={styles.item}>
      {/* outer: JS-driven background color (useNativeDriver: false) */}
      <Animated.View
        style={[
          styles.iconWrap,
          {
            backgroundColor: animatedBg,
            ...(focused
              ? {
                  shadowColor: colors.primaryFill,
                  shadowOpacity: 0.3,
                  shadowRadius: 10,
                  shadowOffset: {width: 0, height: 4},
                  elevation: 4,
                }
              : {}),
          },
        ]}>
        {/* inner: native-driver scale transform */}
        <Animated.View
          style={[styles.iconInner, {transform: [{scale}]}]}>
          <Icon size={22} color={focused ? colors.onPrimaryFill : colors.textFaint} />
        </Animated.View>
      </Animated.View>
      <AppText
        style={[
          styles.label,
          {color: focused ? colors.primary : colors.textFaint},
        ]}>
        {ICONS[route.name] ? t(`tab.${route.name}` as TranslationKey) : route.name}
      </AppText>
    </Pressable>
  );
}

/** Custom tab bar with animated icon-chip on the active tab. */
export function BottomTabBar({state, navigation}: BottomTabBarProps) {
  const layout = useResponsiveLayout();
  const side = tabBarSideInset(layout.width);
  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.safe}>
      <View style={[styles.bar, side ? {marginHorizontal: side} : null]}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };
          return (
            <TabItem
              key={route.key}
              route={route}
              focused={focused}
              onPress={onPress}
            />
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {backgroundColor: colors.white},
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 72,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.neutralTile,
    paddingHorizontal: 6,
    paddingTop: 6,
    ...shadow('md'),
  },
  item: {flex: 1, alignItems: 'center', gap: 5},
  iconWrap: {
    width: 42,
    height: 40,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {fontWeight: '600', fontSize: 11},
});
