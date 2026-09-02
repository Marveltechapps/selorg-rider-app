import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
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

/** Custom tab bar matching the HTML — filled green icon-chip on the active tab. */
export function BottomTabBar({state, navigation}: BottomTabBarProps) {
  return (
    <SafeAreaView edges={['bottom']} style={styles.safe}>
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const Icon = ICONS[route.name] || HomeIcon;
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
            <Pressable key={route.key} onPress={onPress} style={styles.item}>
              <View style={[styles.iconWrap, focused && styles.iconWrapOn]}>
                <Icon
                  size={22}
                  color={focused ? colors.white : colors.textFaint}
                />
              </View>
              <AppText
                style={[
                  styles.label,
                  {color: focused ? colors.primary : colors.textFaint},
                ]}>
                {route.name}
              </AppText>
            </Pressable>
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
  iconWrapOn: {
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: {width: 0, height: 4},
    elevation: 4,
  },
  label: {fontWeight: '600', fontSize: 11},
});
