import { Linking, StyleSheet, Text, View } from 'react-native';
import { CRISIS_LINES } from '../config/resources';
import { colors, spacing, type } from '../theme';
import { Button } from './ui';

// Opens the phone or SMS app. Errors are ignored: a tablet or emulator may have neither.
const open = (url: string) => Linking.openURL(url).catch(() => {});

/** Large call and text buttons for the crisis screen. */
export function CrisisLines() {
  return (
    <View style={styles.lines}>
      {CRISIS_LINES.map((line) => (
        <View key={line.id} style={styles.line}>
          <Text style={styles.lineName}>{line.name}</Text>
          <Button title={line.callLabel} onPress={() => open(line.call)} />
          <Button title={line.textLabel} variant="secondary" onPress={() => open(line.text)} style={{ marginBottom: 0 }} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  lines: { marginBottom: spacing.md },
  line: { marginBottom: spacing.lg },
  lineName: { ...type.strong, color: colors.onSurface, marginBottom: spacing.sm },
});
