import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Stepper } from '../src/components/Stepper';
import { ToolScreen } from '../src/components/ToolScreen';
import { Choice } from '../src/components/ui';
import { formatClock, shiftClock } from '../src/lib/tools';
import { card, colors, spacing, type } from '../src/theme';

const DEFAULT_BEDTIME = 22 * 60 + 30;
const STEP_MIN = 15;
const CHECKLIST = ["Set tomorrow's alarm", 'Dim the lights', 'Put your phone out of reach'];

export default function WindDown() {
  const [bedtime, setBedtime] = useState(DEFAULT_BEDTIME);
  const [done, setDone] = useState<string[]>([]);
  const toggle = (item: string) => setDone((d) => (d.includes(item) ? d.filter((x) => x !== item) : [...d, item]));

  return (
    <ToolScreen title="Wind-down" intro="Pick a bedtime for tonight, then do three small things.">
      <View style={styles.bedtime}>
        <Text style={styles.label}>Tonight's bedtime</Text>
        <Stepper label="bedtime" value={formatClock(bedtime)} step={STEP_MIN} onChange={(by) => setBedtime((t) => shiftClock(t, by))} />
      </View>
      <View style={styles.checklist}>
        {CHECKLIST.map((item) => (
          <Choice key={item} label={item} selected={done.includes(item)} onPress={() => toggle(item)} />
        ))}
      </View>
      {done.length === CHECKLIST.length && (
        <Text style={styles.finished} accessibilityLiveRegion="polite">
          All set. Lights out at {formatClock(bedtime)}.
        </Text>
      )}
    </ToolScreen>
  );
}

const styles = StyleSheet.create({
  bedtime: { ...card, padding: 20, paddingBottom: spacing.sm, marginBottom: spacing.lg },
  label: { ...type.strong, color: colors.onSurface, marginBottom: spacing.md },
  checklist: { gap: spacing.sm },
  finished: { ...type.lead, color: colors.primary, marginTop: spacing.lg },
});
