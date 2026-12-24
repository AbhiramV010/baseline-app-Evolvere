import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ToolScreen } from '../src/components/ToolScreen';
import { Button, Choice, Field } from '../src/components/ui';
import { card, colors, spacing, type } from '../src/theme';

const PILES = ['Today', 'Later', 'Let go'] as const;
type Pile = (typeof PILES)[number];

interface Worry {
  id: number;
  text: string;
  pile: Pile | null;
}

/** Worries live only in this screen's memory. They are never saved or sent, by design. */
export default function BrainDump() {
  const [draft, setDraft] = useState('');
  const [worries, setWorries] = useState<Worry[]>([]);

  function add() {
    const text = draft.trim();
    if (!text) return;
    setWorries((all) => [...all, { id: all.length, text, pile: null }]);
    setDraft('');
  }

  const move = (id: number, pile: Pile) => setWorries((all) => all.map((w) => (w.id === id ? { ...w, pile } : w)));

  const groups = [
    { title: 'To sort', items: worries.filter((w) => w.pile === null) },
    ...PILES.map((pile) => ({ title: pile, items: worries.filter((w) => w.pile === pile) })),
  ].filter((g) => g.items.length > 0);

  return (
    <ToolScreen title="Brain dump" intro="Write down what's on your mind, then sort it. Nothing here is saved: it's gone when you close this.">
      <Field label="One worry at a time" value={draft} onChangeText={setDraft} onSubmitEditing={add} maxLength={200} submitBehavior="submit" />
      <Button title="Add" variant="secondary" compact onPress={add} disabled={!draft.trim()} />
      {groups.map((group) => (
        <View key={group.title} style={styles.group}>
          <Text style={styles.heading} accessibilityRole="header">
            {group.title}
          </Text>
          {group.items.map((worry) => (
            <View key={worry.id} style={styles.worry}>
              <Text style={styles.text}>{worry.text}</Text>
              <View style={styles.piles} accessibilityRole="radiogroup">
                {PILES.map((pile) => (
                  <Choice key={pile} role="radio" label={pile} selected={worry.pile === pile} onPress={() => move(worry.id, pile)} />
                ))}
              </View>
            </View>
          ))}
        </View>
      ))}
    </ToolScreen>
  );
}

const styles = StyleSheet.create({
  group: { marginTop: spacing.lg },
  heading: { ...type.heading, color: colors.onSurface, marginBottom: spacing.sm },
  worry: { ...card, padding: spacing.md, marginBottom: spacing.sm },
  text: { ...type.body, color: colors.onSurface, marginBottom: spacing.md },
  piles: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
