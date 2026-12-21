// Small shared building blocks so every screen looks and behaves the same.

import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius, spacing } from '../theme';
import { CrisisFooter } from './CrisisFooter';

/**
 * Page wrapper: scrollable content with the crisis footer pinned to the bottom.
 * `edges` lets screens under a header (tabs, modals) skip the top safe-area inset.
 */
export function Screen({
  children,
  edges = ['top', 'bottom'],
  refreshing,
  onRefresh,
  bottom,
}: {
  children: ReactNode;
  edges?: ('top' | 'bottom')[];
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Optional action pinned above the crisis footer (e.g. a long page's main button). */
  bottom?: ReactNode;
}) {
  return (
    <SafeAreaView style={styles.safe} edges={edges}>
      {/* Android draws edge-to-edge, so the window doesn't shrink for the keyboard: pad instead. */}
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined}
        >
          {children}
        </ScrollView>
        {bottom ? <View style={styles.bottomBar}>{bottom}</View> : null}
      </KeyboardAvoidingView>
      <CrisisFooter />
    </SafeAreaView>
  );
}

/** Full-screen spinner that still shows the crisis footer. */
export function LoadingScreen({ label }: { label?: string }) {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
        {label ? <Text style={[styles.muted, { marginTop: spacing.md }]}>{label}</Text> : null}
      </View>
      <CrisisFooter />
    </SafeAreaView>
  );
}

export function Title({ children }: { children: ReactNode }) {
  return <Text style={styles.title}>{children}</Text>;
}

export function Body({ children, muted, style }: { children: ReactNode; muted?: boolean; style?: object }) {
  return <Text style={[styles.body, muted && styles.muted, style]}>{children}</Text>;
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading,
  disabled,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'link';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const isDisabled = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        styles[variant],
        pressed && { opacity: 0.8 },
        isDisabled && { opacity: 0.5 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' || variant === 'danger' ? colors.primaryText : colors.primary} />
      ) : (
        <Text style={[styles.buttonText, styles[`${variant}Text`]]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Field({ label, error, ...props }: TextInputProps & { label: string; error?: string | null }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.muted}
        style={[styles.input, focused && styles.inputFocused, error ? { borderColor: colors.danger } : null]}
        accessibilityLabel={label}
        {...props}
        onFocus={(e) => {
          setFocused(true);
          props.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          props.onBlur?.(e);
        }}
      />
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

export function Notice({ children, tone = 'error' }: { children: ReactNode; tone?: 'error' | 'info' | 'success' }) {
  const bg = tone === 'error' ? colors.dangerBg : tone === 'success' ? '#E8F5E9' : colors.accentBg;
  const fg = tone === 'error' ? colors.danger : tone === 'success' ? colors.success : colors.text;
  return (
    <View style={[styles.notice, { backgroundColor: bg }]} accessibilityLiveRegion="polite">
      <Text style={{ color: fg, fontSize: 15, lineHeight: 21 }}>{children}</Text>
    </View>
  );
}

/** Small rounded label, e.g. "Demo data" or "Lower than your usual". */
export function Pill({ label, tone = 'neutral' }: { label: string; tone?: 'neutral' | 'good' | 'changed' | 'info' }) {
  const palette = {
    neutral: { bg: '#EEF0F5', fg: colors.muted },
    good: { bg: '#E7F5EC', fg: colors.success },
    changed: { bg: colors.accentBg, fg: '#92400E' },
    info: { bg: '#E8ECFF', fg: colors.primary },
  }[tone];
  return (
    <View style={[styles.pill, { backgroundColor: palette.bg }]}>
      <Text style={[styles.pillText, { color: palette.fg }]}>{label}</Text>
    </View>
  );
}

/** Uppercase label above a group of settings or content. */
export function SectionLabel({ children }: { children: ReactNode }) {
  return <Text style={styles.sectionLabel}>{children}</Text>;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safe: { flex: 1, backgroundColor: colors.bg },
  bottomBar: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm + 4,
    backgroundColor: colors.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  pill: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  pillText: { fontSize: 13, fontWeight: '600' },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: colors.muted,
    textTransform: 'uppercase',
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  inputFocused: { borderColor: colors.primary, borderWidth: 2 },
  content: { padding: spacing.md, paddingBottom: spacing.xl, flexGrow: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 26, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },
  body: { fontSize: 16, lineHeight: 23, color: colors.text, marginBottom: spacing.sm },
  muted: { color: colors.muted },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  button: {
    minHeight: 48,
    borderRadius: radius,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm + 4,
  },
  primary: { backgroundColor: colors.primary },
  secondary: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.primary },
  danger: { backgroundColor: colors.danger },
  link: { backgroundColor: 'transparent', minHeight: 40 },
  buttonText: { fontSize: 16, fontWeight: '600' },
  primaryText: { color: colors.primaryText },
  secondaryText: { color: colors.primary },
  dangerText: { color: colors.primaryText },
  linkText: { color: colors.primary },
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: spacing.xs },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius,
    paddingHorizontal: spacing.md,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.card,
  },
  fieldError: { color: colors.danger, fontSize: 13, marginTop: spacing.xs },
  notice: { borderRadius: radius, padding: spacing.md, marginBottom: spacing.md },
});
