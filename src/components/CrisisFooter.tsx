import { Linking, StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '../theme';

// Opens the phone or SMS app. Errors are ignored: an emulator may have no dialer.
const open = (url: string) => Linking.openURL(url).catch(() => {});

/** Shown at the bottom of every screen. Every number is tappable. */
export function CrisisFooter() {
  return (
    <View style={styles.footer} accessibilityRole="summary">
      <Text style={styles.text}>
        Need help now?{' '}
        <Text style={styles.link} accessibilityRole="link" onPress={() => open('tel:988')}>
          Call
        </Text>{' '}
        or{' '}
        <Text style={styles.link} accessibilityRole="link" onPress={() => open('sms:988')}>
          text 9-8-8
        </Text>
        . Kids Help Phone:{' '}
        <Text style={styles.link} accessibilityRole="link" onPress={() => open('tel:18006686868')}>
          1-800-668-6868
        </Text>{' '}
        or{' '}
        <Text style={styles.link} accessibilityRole="link" onPress={() => open('sms:686868?body=CONNECT')}>
          text CONNECT to 686868
        </Text>
        .
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.card,
  },
  text: { fontSize: 13, lineHeight: 19, color: colors.muted, textAlign: 'center' },
  link: { color: colors.primary, fontWeight: '600', textDecorationLine: 'underline' },
});
