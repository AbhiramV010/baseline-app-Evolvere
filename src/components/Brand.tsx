import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors, spacing } from '../theme';

/** App mark + name, shown at the top of the sign-in and sign-up screens. Same mark as assets/icon.png. */
export function Brand() {
  return (
    <View style={styles.row} accessibilityRole="header" accessibilityLabel="Kilter">
      <Svg width={36} height={36} viewBox="0 0 1024 1024">
        <Rect width={1024} height={1024} rx={284} fill={colors.primary} />
        {/* A K whose arm ends in a dot, like the check-in dots on the History charts. */}
        <Path
          d="M353 303V727M661 727L449 515L559 405"
          stroke="#fff"
          strokeWidth={104}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Circle cx={668} cy={296} r={60} fill={colors.accent} />
      </Svg>
      <Text style={styles.name}>Kilter</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md, marginBottom: spacing.lg },
  name: { fontSize: 20, fontWeight: '700', color: colors.text },
});
