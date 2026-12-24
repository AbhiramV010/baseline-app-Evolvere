import { Linking, StyleSheet, Text, View } from 'react-native';
import { CRISIS_LINES } from '../config/resources';
import { colors, spacing, type } from '../theme';

// Opens the phone or SMS app. Errors are ignored: an emulator may have no dialer.
const open = (url: string) => Linking.openURL(url).catch(() => {});

const [helpline, kidsHelpPhone] = CRISIS_LINES;

/** Shown at the bottom of every screen. Every number is tappable. */
export function CrisisFooter() {
  return (
    <View style={styles.footer} accessibilityRole="summary">
      <Text style={styles.text}>
        Need help now?{' '}
        <Text style={styles.link} accessibilityRole="link" onPress={() => open(helpline.call)}>
          Call
        </Text>{' '}
        or{' '}
        <Text style={styles.link} accessibilityRole="link" onPress={() => open(helpline.text)}>
          text 9-8-8
        </Text>
        . Kids Help Phone:{' '}
        <Text style={styles.link} accessibilityRole="link" onPress={() => open(kidsHelpPhone.call)}>
          1-800-668-6868
        </Text>{' '}
        or{' '}
        <Text style={styles.link} accessibilityRole="link" onPress={() => open(kidsHelpPhone.text)}>
          text CONNECT to 686868
        </Text>
        .
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, backgroundColor: colors.surface },
  text: { ...type.caption, lineHeight: 20, color: colors.onSurfaceVariant, textAlign: 'center' },
  link: { color: colors.primary, textDecorationLine: 'underline' },
});
