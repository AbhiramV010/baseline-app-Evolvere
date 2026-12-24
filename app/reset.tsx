import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { ToolScreen } from '../src/components/ToolScreen';
import { Button } from '../src/components/ui';
import { BREATH_IN_MS, BREATH_OUT_MS, RESET_MS, breathAt } from '../src/lib/tools';
import { colors, shape, spacing, type } from '../src/theme';

const SMALL = 0.6;
const PROMPTS = { in: 'Breathe in', out: 'Breathe out', done: 'Done' };

export default function Reset() {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const scale = useRef(new Animated.Value(SMALL)).current;
  const { phase, secondsLeft } = breathAt(elapsed);
  const running = startedAt != null && phase !== 'done';

  // Read the clock each time rather than counting ticks, so a slow phone can't stretch the two minutes.
  useEffect(() => {
    if (startedAt == null) return;
    const timer = setInterval(() => {
      const now = Date.now() - startedAt;
      setElapsed(now);
      if (now >= RESET_MS) clearInterval(timer);
    }, 200);
    return () => clearInterval(timer);
  }, [startedAt]);

  useEffect(() => {
    if (!running) return;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (cancelled || reduceMotion) return; // the words and countdown are enough to follow
      Animated.timing(scale, {
        toValue: phase === 'in' ? 1 : SMALL,
        duration: phase === 'in' ? BREATH_IN_MS : BREATH_OUT_MS,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }).start();
    });
    return () => {
      cancelled = true;
    };
  }, [running, phase, scale]);

  function start() {
    scale.setValue(SMALL);
    setElapsed(0);
    setStartedAt(Date.now());
  }

  function stop() {
    scale.stopAnimation();
    scale.setValue(SMALL);
    setElapsed(0);
    setStartedAt(null);
  }

  return (
    <ToolScreen title="Reset" intro="Two minutes: in for 4 seconds, out for 6. Stop any time.">
      <View style={styles.stage}>
        <Animated.View style={[styles.circle, { transform: [{ scale }] }]} />
        <View style={styles.words}>
          <Text style={styles.prompt} accessibilityLiveRegion="polite">
            {startedAt == null ? 'Ready' : PROMPTS[phase]}
          </Text>
          {running && (
            <Text style={styles.time}>
              {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
            </Text>
          )}
        </View>
      </View>
      {running ? (
        <Button title="Stop" variant="secondary" onPress={stop} />
      ) : (
        <Button title={phase === 'done' ? 'Go again' : 'Start'} onPress={start} />
      )}
    </ToolScreen>
  );
}

const styles = StyleSheet.create({
  stage: { height: 300, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg },
  circle: { position: 'absolute', width: 280, height: 280, borderRadius: shape.full, backgroundColor: colors.primaryContainer },
  words: { alignItems: 'center' },
  prompt: { ...type.heading, color: colors.onPrimaryContainer },
  time: { ...type.body, color: colors.onPrimaryContainer },
});
