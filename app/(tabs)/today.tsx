import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BarChart } from '../../src/components/MetricChart';
import { SleepEntry } from '../../src/components/SleepEntry';
import { Body, Button, LoadingScreen, Notice, Screen } from '../../src/components/ui';
import { THRESHOLDS } from '../../src/config/thresholds';
import { compareToUsual, evaluate, isDayOff, isMetricOff, type Evaluation } from '../../src/lib/baseline';
import { addDays, dateRange, shortLabel, todayKey } from '../../src/lib/dates';
import { METRIC_TITLES, formatMetric, usualText } from '../../src/lib/format';
import { useSession } from '../../src/lib/session';
import type { DayMetrics, MetricKey } from '../../src/lib/types';
import { useUserData } from '../../src/lib/useUserData';
import { card, colors, dataColors, fonts, shape, ripple, spacing, type } from '../../src/theme';

const CHART_DAYS = 14;

/** Says how things are going, so the numbers below are the detail. Keep these short: they must fit on one line. */
function headline({ latest, flagged, offStreak, learning, stale, baseline }: Evaluation): string {
  if (!latest) return 'No numbers yet';
  if (flagged) return `${offStreak} days off your usual`;
  if (stale) return 'No recent numbers';
  if (learning) return 'Learning your usual';
  return isDayOff(latest, baseline) ? 'A bit off your usual' : 'Close to your usual';
}

/** A big value with its units, and the spaces between, in the text font: "4 h 43 min". */
function Value({ metric, value, big, off }: { metric: MetricKey; value: number | null; big?: boolean; off: boolean }) {
  return (
    <Text style={[big ? styles.valueBig : styles.value, off && { color: dataColors.off }]} adjustsFontSizeToFit numberOfLines={1}>
      {formatMetric(metric, value)
        .split(/(\d+|—)/)
        .map((part, i) => (
          <Text key={i} style={i % 2 === 0 && (big ? styles.unitBig : styles.unit)}>
            {part.replace(/ /g, '\u00a0')}
          </Text>
        ))}
    </Text>
  );
}

function Tile({ metric, latest, usual }: { metric: MetricKey; latest: DayMetrics; usual: number | null }) {
  const value = latest[metric];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Opens History"
      onPress={() => router.navigate({ pathname: '/history', params: { metric } })}
      android_ripple={ripple}
      style={styles.tile}
    >
      <Text style={styles.metricName}>{METRIC_TITLES[metric]}</Text>
      <View>
        <Value metric={metric} value={value} off={isMetricOff(metric, value, usual)} />
        <Text style={styles.compare}>{usualText(metric, value, usual, compareToUsual(metric, value, usual))}</Text>
      </View>
    </Pressable>
  );
}

/** Stands in for a heart metric when sleep is typed in by hand. */
function ConnectTile({ metric }: { metric: MetricKey }) {
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push('/connect')} android_ripple={ripple} style={styles.tile}>
      <Text style={styles.metricName}>{METRIC_TITLES[metric]}</Text>
      <Text style={styles.compare}>Connect a device to see this</Text>
    </Pressable>
  );
}

export default function Today() {
  const { user, profile } = useSession();
  const isManual = profile?.source === 'manual';
  const [editingSleep, setEditingSleep] = useState(false);
  const { days, checkIns, loading, refreshing, error, reload } = useUserData({ syncGoogle: true });

  if (loading) return <LoadingScreen label="Loading your numbers…" />;

  const result = evaluate(days, todayKey());
  const { latest, baseline, flagged, learning, daysWithData } = result;
  const byDate = new Map(days.map((d) => [d.date, d]));
  const today = new Date().toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' });
  // Once they've checked in today, swap the invitation for a quiet thank-you.
  const checkedInToday = checkIns.some((c) => c.date === todayKey());
  const canCheckIn = !!latest && !checkedInToday;
  const todaysSleep = byDate.get(todayKey())?.sleepMin ?? null;
  const openCheckIn = () => router.push('/check-in');

  return (
    <Screen refreshing={refreshing} onRefresh={reload} edges={['top']}>
      <View style={styles.meta}>
        <Text style={styles.metaText}>{today}</Text>
        {profile?.source === 'demo' && <Text style={styles.metaText}>Demo data</Text>}
      </View>
      <Text style={styles.headline} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>
        {headline(result)}
      </Text>
      {error && <Notice>{error}</Notice>}

      {learning && (
        <View style={styles.learning}>
          <View style={styles.steps}>
            {Array.from({ length: THRESHOLDS.minDaysBeforeFlags }, (_, i) => (
              <View key={i} style={[styles.step, i < daysWithData && { backgroundColor: colors.primary }]} />
            ))}
          </View>
          <Body muted>
            Day {daysWithData} of {THRESHOLDS.minDaysBeforeFlags}. Your usual range gets more accurate as more days come
            in.
          </Body>
        </View>
      )}
      {isManual && user && (todaysSleep == null || editingSleep) && (
        <SleepEntry
          uid={user.uid}
          saved={todaysSleep}
          usual={baseline.sleepMin}
          onSaved={() => {
            setEditingSleep(false);
            reload();
          }}
          onCancel={editingSleep ? () => setEditingSleep(false) : undefined}
        />
      )}
      {!latest && !isManual && <Body muted>Once your Fitbit syncs, your numbers will appear here. Pull down to check again.</Body>}

      {canCheckIn && flagged && (
        <View style={styles.invite}>
          <Text style={styles.inviteTitle}>Want to check in?</Text>
          <Text style={styles.inviteText}>It takes less than a minute.</Text>
          <Button title="Check in" compact onPress={openCheckIn} style={styles.inviteButton} />
        </View>
      )}
      {checkedInToday && <Body muted>Thanks for checking in today. Your summary is in History.</Body>}

      {latest && (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Opens History"
            onPress={() => router.navigate({ pathname: '/history', params: { metric: 'sleepMin' } })}
            android_ripple={ripple}
            style={styles.sleep}
          >
            <View style={styles.meta}>
              <Text style={styles.metricName}>{METRIC_TITLES.sleepMin}</Text>
              {latest.date !== todayKey() && <Text style={styles.metaText}>{shortLabel(latest.date)}</Text>}
            </View>
            <Value
              metric="sleepMin"
              value={latest.sleepMin}
              big
              off={isMetricOff('sleepMin', latest.sleepMin, baseline.sleepMin)}
            />
            <Text style={styles.compare}>
              {usualText(
                'sleepMin',
                latest.sleepMin,
                baseline.sleepMin,
                compareToUsual('sleepMin', latest.sleepMin, baseline.sleepMin),
              )}
            </Text>
            <View style={styles.sleepChart}>
              <BarChart
                height={112}
                usual={baseline.sleepMin}
                points={dateRange(addDays(latest.date, -(CHART_DAYS - 1)), latest.date).map((date) => {
                  const value = byDate.get(date)?.sleepMin ?? null;
                  return { date, value, off: isMetricOff('sleepMin', value, baseline.sleepMin) };
                })}
              />
            </View>
          </Pressable>
          {isManual && todaysSleep != null && !editingSleep && (
            <Button title="Change last night's sleep" variant="link" compact onPress={() => setEditingSleep(true)} style={styles.change} />
          )}
        </>
      )}
      {isManual ? (
        <View style={styles.tiles}>
          <ConnectTile metric="restingHr" />
          <View style={styles.tileDivider} />
          <ConnectTile metric="hrv" />
        </View>
      ) : (
        latest && (
          <View style={styles.tiles}>
            <Tile metric="restingHr" latest={latest} usual={baseline.restingHr} />
            <View style={styles.tileDivider} />
            <Tile metric="hrv" latest={latest} usual={baseline.hrv} />
          </View>
        )
      )}

      {canCheckIn && !flagged && <Button title="Check in anyway" variant="secondary" onPress={openCheckIn} style={styles.checkIn} />}
      <Text style={styles.footnote}>
        Your usual is the middle value of your last {THRESHOLDS.windowDays} days. Kilter describes changes; it doesn't
        diagnose anything.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  meta: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  metaText: { ...type.bodySmall, color: colors.onSurfaceVariant },
  headline: { ...type.display, fontSize: 29, color: colors.onSurface, marginTop: spacing.sm, marginBottom: spacing.md },
  learning: { marginTop: spacing.sm },
  steps: { flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.md },
  step: { flex: 1, height: 8, borderRadius: shape.full, backgroundColor: colors.surfaceContainerHighest },
  // The only solid block of colour on the screen, so it leads when it's there.
  invite: { backgroundColor: colors.primaryContainer, borderRadius: shape.xl, padding: 20, marginBottom: spacing.lg },
  inviteTitle: { ...type.heading, color: colors.onPrimaryContainer },
  inviteText: { ...type.body, color: colors.onPrimaryContainer, marginBottom: spacing.md },
  inviteButton: { marginBottom: 0 },
  checkIn: { marginTop: spacing.lg, marginBottom: 0 },
  // Sleep sits straight on the paper: its size does the work of a card.
  sleep: { paddingVertical: spacing.sm, marginBottom: spacing.lg },
  sleepChart: { marginTop: spacing.lg },
  metricName: { ...type.strong, color: colors.onSurface },
  valueBig: { ...type.numberLarge, color: colors.onSurface },
  value: { ...type.number, color: colors.onSurface },
  unitBig: { fontFamily: fonts.text, fontSize: 24, letterSpacing: 2 },
  unit: { fontFamily: fonts.text, fontSize: 16 },
  compare: { ...type.bodySmall, color: colors.onSurfaceVariant },
  change: { paddingHorizontal: 0, marginTop: -spacing.md },
  tiles: { ...card, flexDirection: 'row', overflow: 'hidden' },
  tile: { flex: 1, justifyContent: 'space-between', gap: spacing.md, padding: spacing.md },
  tileDivider: { width: StyleSheet.hairlineWidth, backgroundColor: colors.outlineVariant },
  footnote: { ...type.caption, color: colors.onSurfaceVariant, marginTop: spacing.lg },
});
