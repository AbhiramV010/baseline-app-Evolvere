import type { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, ripple, shape, spacing, type } from '../theme';
import { Icon, type IconName } from './Icon';

type NavBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const ICONS: Record<string, IconName> = { today: 'home', tools: 'tools', history: 'chart', settings: 'settings' };

/** Material 3 navigation bar: the active destination gets a pill behind its icon. */
export function NavBar({ state, descriptors, emitter, navigateToTab }: NavBarProps) {
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: bottom }]} accessibilityRole="tablist">
      {state.routes.map((route, index) => {
        const active = state.index === index;
        const label = descriptors[route.key].options.title ?? route.name;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={label}
            onPress={() => {
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!active && !event.defaultPrevented) navigateToTab(route.key);
            }}
            android_ripple={{ ...ripple, borderless: true, radius: 48 }}
            style={styles.item}
          >
            <View style={[styles.indicator, active && { backgroundColor: colors.secondaryContainer }]}>
              <Icon name={ICONS[route.name]} color={active ? colors.onSecondaryContainer : colors.onSurfaceVariant} />
            </View>
            <Text style={[styles.label, active && { color: colors.onSurface }]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: colors.surfaceContainer },
  item: { flex: 1, height: 72, alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  indicator: { width: 64, height: 32, borderRadius: shape.full, alignItems: 'center', justifyContent: 'center' },
  label: { ...type.caption, color: colors.onSurfaceVariant },
});
