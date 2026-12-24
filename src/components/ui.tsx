// Material 3 building blocks shared by every screen.

import { Children, useState, type ReactNode } from 'react';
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
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, shape, ripple, spacing, type } from '../theme';
import { CrisisFooter } from './CrisisFooter';
import { Icon, type IconName } from './Icon';

/**
 * Page wrapper: scrollable content with the crisis footer pinned to the bottom.
 * `edges` lets tab screens skip the bottom inset, which the navigation bar handles.
 */
export function Screen({
  children,
  edges = ['top', 'bottom'],
  refreshing,
  onRefresh,
  top,
  bottom,
}: {
  children: ReactNode;
  edges?: ('top' | 'bottom')[];
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Optional app bar pinned above the content. */
  top?: ReactNode;
  /** Optional action pinned above the crisis footer (e.g. a long page's main button). */
  bottom?: ReactNode;
}) {
  return (
    <SafeAreaView style={styles.safe} edges={edges}>
      {top}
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
        {label ? <Text style={styles.loadingLabel}>{label}</Text> : null}
      </View>
      <CrisisFooter />
    </SafeAreaView>
  );
}

/** Top app bar with only a close button; the page's own headline says what it is. */
export function CloseBar({ onClose }: { onClose: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Close"
      onPress={onClose}
      android_ripple={ripple}
      style={styles.close}
    >
      <Icon name="close" color={colors.onSurface} />
    </Pressable>
  );
}

export function Title({ children }: { children: ReactNode }) {
  return (
    <Text style={styles.title} accessibilityRole="header">
      {children}
    </Text>
  );
}

export function Body({ children, muted }: { children: ReactNode; muted?: boolean }) {
  return <Text style={[styles.body, muted && styles.muted]}>{children}</Text>;
}

const BUTTONS = {
  primary: { bg: colors.primary, fg: colors.onPrimary },
  secondary: { bg: colors.secondaryContainer, fg: colors.onSecondaryContainer },
  danger: { bg: colors.errorContainer, fg: colors.onErrorContainer },
  link: { bg: 'transparent', fg: colors.primary },
};

/** Filled (primary), tonal (secondary, danger) and text (link) buttons. `compact` hugs its label. */
export function Button({
  title,
  onPress,
  variant = 'primary',
  loading,
  disabled,
  compact,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: keyof typeof BUTTONS;
  loading?: boolean;
  disabled?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const isDisabled = disabled || loading;
  const { bg, fg } = BUTTONS[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      onPress={onPress}
      disabled={isDisabled}
      android_ripple={ripple}
      style={[
        styles.button,
        compact && styles.buttonCompact,
        { backgroundColor: bg },
        disabled && !loading && styles.disabled,
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : <Text style={[styles.buttonText, { color: fg }]}>{title}</Text>}
    </Pressable>
  );
}

/** Selectable chip. Use role "radio" when only one can be picked. */
export function Choice({
  label,
  selected,
  onPress,
  role = 'checkbox',
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  role?: 'checkbox' | 'radio';
}) {
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      android_ripple={ripple}
      style={[styles.choice, selected && styles.choiceSelected]}
    >
      {selected && <Icon name="check" size={18} color={colors.onSecondaryContainer} />}
      <Text style={[styles.choiceText, selected && { color: colors.onSecondaryContainer }]}>{label}</Text>
    </Pressable>
  );
}

/** Outlined text field. */
export function Field({ label, style, ...props }: TextInputProps & { label: string }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.field, focused && styles.fieldFocused]}>
      <Text style={[styles.fieldLabel, focused && { color: colors.primary }]}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.onSurfaceVariant}
        cursorColor={colors.primary}
        accessibilityLabel={label}
        {...props}
        style={[styles.input, style]}
        onFocus={(e) => {
          setFocused(true);
          props.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          props.onBlur?.(e);
        }}
      />
    </View>
  );
}

const NOTICES = {
  error: { icon: 'error', bg: colors.errorContainer, fg: colors.onErrorContainer },
  info: { icon: 'info', bg: colors.surfaceContainerHigh, fg: colors.onSurface },
  success: { icon: 'check', bg: colors.surfaceContainerHigh, fg: colors.onSurface },
} as const;

export function Notice({ children, tone = 'error' }: { children: ReactNode; tone?: keyof typeof NOTICES }) {
  const { icon, bg, fg } = NOTICES[tone];
  return (
    <View style={[styles.notice, { backgroundColor: bg }]} accessibilityLiveRegion="polite">
      <Icon name={icon} size={20} color={fg} />
      <Text style={[styles.noticeText, { color: fg }]}>{children}</Text>
    </View>
  );
}

/** Segmented list: rows share one rounded outline, separated by thin gaps. */
export function List({ children }: { children: ReactNode }) {
  return (
    <View style={styles.list}>
      {Children.toArray(children)}
    </View>
  );
}

export function ListRow({
  title,
  supporting,
  icon,
  onPress,
  loading,
  disabled,
}: {
  title: string;
  supporting?: string | null;
  /** Trailing icon: says what tapping the row does. */
  icon?: IconName;
  onPress?: () => void;
  loading?: boolean;
  disabled?: boolean;
}) {
  const content = (
    <>
      <View style={styles.flex}>
        <Text style={styles.rowTitle}>{title}</Text>
        {supporting ? <Text style={styles.rowSupporting}>{supporting}</Text> : null}
      </View>
      {loading ? (
        <ActivityIndicator color={colors.primary} />
      ) : icon ? (
        <Icon name={icon} color={colors.onSurfaceVariant} />
      ) : null}
    </>
  );
  if (!onPress) return <View style={styles.row}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      onPress={onPress}
      disabled={disabled || loading}
      android_ripple={ripple}
      style={[styles.row, disabled && !loading && styles.disabled]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safe: { flex: 1, backgroundColor: colors.surface },
  // Capped and centred, so wide screens don't stretch the phone layout.
  content: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 20, paddingTop: spacing.md, paddingBottom: spacing.lg,
    flexGrow: 1,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingLabel: { ...type.body, color: colors.onSurfaceVariant, marginTop: spacing.md },
  bottomBar: { width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 20, paddingTop: spacing.sm },
  close: {
    width: 48,
    height: 48,
    margin: spacing.sm,
    borderRadius: shape.full,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { ...type.display, color: colors.onSurface, marginTop: spacing.md, marginBottom: spacing.md },
  body: { ...type.body, color: colors.onSurface, marginBottom: spacing.md },
  muted: { color: colors.onSurfaceVariant },
  button: {
    minHeight: 56,
    borderRadius: shape.full,
    overflow: 'hidden',
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  buttonCompact: { minHeight: 48, alignSelf: 'flex-start' },
  buttonText: { ...type.strong, textAlign: 'center' },
  disabled: { opacity: 0.38 },
  choice: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: shape.md,
    borderWidth: 1,
    borderColor: colors.outline,
    overflow: 'hidden',
  },
  choiceSelected: { backgroundColor: colors.secondaryContainer, borderColor: colors.secondaryContainer, borderRadius: shape.full },
  choiceText: { ...type.body, color: colors.onSurface },
  field: {
    minHeight: 64,
    borderRadius: shape.md,
    borderWidth: 1,
    borderColor: colors.outline,
    padding: 1, // keeps the size steady when the focused outline gets thicker
    paddingTop: spacing.sm + 1,
    marginBottom: spacing.md,
  },
  fieldFocused: { borderWidth: 2, borderColor: colors.primary, padding: 0, paddingTop: spacing.sm },
  fieldLabel: { ...type.caption, color: colors.onSurfaceVariant, paddingHorizontal: spacing.md },
  input: {
    fontFamily: type.body.fontFamily,
    fontSize: type.body.fontSize,
    color: colors.onSurface,
    minHeight: 36,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  notice: {
    borderRadius: shape.lg,
    flexDirection: 'row',
    gap: spacing.md - spacing.xs,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  noticeText: { ...type.bodySmall, flex: 1 },
  list: { borderRadius: shape.lg, overflow: 'hidden', gap: 2, marginBottom: spacing.lg },
  row: {
    minHeight: 64,
    backgroundColor: colors.surfaceContainer,
    borderRadius: shape.xs,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md - spacing.xs,
  },
  rowTitle: { ...type.strong, color: colors.onSurface },
  rowSupporting: { ...type.bodySmall, color: colors.onSurfaceVariant },
});
