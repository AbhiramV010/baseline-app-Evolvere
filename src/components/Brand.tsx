import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { colors, spacing } from '../theme';

/** App mark + name, shown at the top of the sign-in and sign-up screens. */
export function Brand() {
  return (
    <View style={styles.row} accessibilityRole="header" accessibilityLabel="Baseline">
      <Svg width={36} height={36} viewBox="0 0 36 36">
        <Rect width={36} height={36} rx={10} fill={colors.primary} />
        {/* A steady line with one gentle bump: "your usual, and a change". */}
        <Path
          d="M7 21h7l3-7 4 11 3-4h5"
          stroke="#fff"
          strokeWidth={2.5}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
      <Text style={styles.name}>Baseline</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md, marginBottom: spacing.lg },
  name: { fontSize: 20, fontWeight: '700', color: colors.text },
});
