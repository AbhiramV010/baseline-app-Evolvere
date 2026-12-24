import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, ripple, shape, spacing, type } from '../theme';

/** A value with minus and plus buttons either side. */
export function Stepper({ label, value, step, onChange }: { label: string; value: string; step: number; onChange: (by: number) => void }) {
  const button = (sign: 1 | -1) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${sign > 0 ? 'More' : 'Fewer'} ${label}`}
      onPress={() => onChange(sign * step)}
      android_ripple={ripple}
      style={styles.stepButton}
    >
      <Text style={styles.stepSign}>{sign > 0 ? '+' : '−'}</Text>
    </Pressable>
  );
  return (
    <View style={styles.stepper}>
      {button(-1)}
      <View style={styles.stepValue}>
        <Text style={styles.number}>{value}</Text>
        <Text style={styles.unit}>{label}</Text>
      </View>
      {button(1)}
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  stepButton: {
    width: 56,
    height: 56,
    borderRadius: shape.full,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.secondaryContainer,
  },
  stepSign: { ...type.heading, color: colors.onSecondaryContainer },
  stepValue: { alignItems: 'center' },
  number: { ...type.number, color: colors.onSurface },
  unit: { ...type.bodySmall, color: colors.onSurfaceVariant },
});
