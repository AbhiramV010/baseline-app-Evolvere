import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Sparkline } from '../../src/components/MetricChart';
import { Body, Button, Card, LoadingScreen, Notice, Pill, Screen } from '../../src/components/ui';
import { THRESHOLDS } from '../../src/config/thresholds';
import { METRICS, compareToUsual, evaluate, normalRange, type Comparison } from '../../src/lib/baseline';
import { addDays, dateRange, shortLabel, todayKey } from '../../src/lib/dates';
import { METRIC_TITLES, comparisonText, formatMetric } from '../../src/lib/format';
import { useSession } from '../../src/lib/session';
import type { DayMetrics, MetricKey } from '../../src/lib/types';
import { useUserData } from '../../src/lib/useUserData';
import { colors, spacing } from '../../src/theme';

const SPARK_DAYS = 14;

const PILL_TONE: Record<Comparison, 'good' | 'changed' | 'neutral'> = {
  usual: 'good',
  lower: 'changed',
  higher: 'changed',
  unknown: 'neutral',
};

function MetricCard({
  metric,
  latest,
  med,
  recent,
}: {
  metric: MetricKey;
  latest: DayMetrics;
  med: number | null;
  recent: (number | null)[];
}) {
  const value = latest[metric];
  const comparison = compareToUsual(metric, value, med);
  const range = med != null ? normalRange(metric, med) : null;
  return (
    <Card>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{METRIC_TITLES[metric]}</Text>
        <Pill label={comparisonText(comparison)} tone={PILL_TONE[comparison]} />
      </View>
      <Text style={styles.value}>{formatMetric(metric, value)}</Text>
      {range && (
        <Text style={styles.range}>
          Usual {formatMetric(metric, range.low)} – {formatMetric(metric, range.high)}
        </Text>
      )}
      <Sparkline values={recent} band={range} />
    </Card>
  );
}

export default function Today() {
  const { profile } = useSession();
  const { days, checkIns, loading, refreshing, error, reload } = useUserData({ syncGoogle: true });

  if (loading) return <LoadingScreen label="Loading your numbers…" />;

  const result = evaluate(days);
  const latest = result.latest;
  const name = profile?.displayName;
  const byDate = new Map(days.map((d) => [d.date, d]));
  const sparkDates = latest ? dateRange(addDays(latest.date, -(SPARK_DAYS - 1)), latest.date) : [];
  const today = new Date().toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' });
  // Once they've checked in today, swap the invitation for a quiet thank-you.
  const checkedInToday = checkIns.some((c) => c.date === todayKey());

  return (
    <Screen refreshing={refreshing} onRefresh={reload} edges={['top']}>
      <Text style={styles.date}>{today}</Text>
      <View style={styles.titleRow}>
        <Text style={styles.greeting}>{name ? `Hi ${name}` : 'Hi there'}</Text>
        {profile?.source === 'demo' && <Pill label="Demo data" tone="info" />}
      </View>
      {error && <Notice>{error}</Notice>}

      {checkedInToday && <Notice tone="success">Thanks for checking in today. Your summary is in History.</Notice>}

      {result.flagged && !checkedInToday && (
        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>You've been off your usual for {result.offStreak} days</Text>
          <Text style={styles.bannerText}>Want to check in? It takes less than a minute.</Text>
          <Button title="Check in" onPress={() => router.push('/check-in')} style={{ marginBottom: 0 }} />
        </View>
      )}

      {result.learning && (
        <Notice tone="info">
          Learning your baseline: day {result.daysWithData} of {THRESHOLDS.minDaysBeforeFlags}. Your usual range gets
          more accurate as more days come in.
        </Notice>
      )}

      {!latest ? (
        <Card>
          <Body>No data yet. Once your Fitbit syncs, your numbers will appear here.</Body>
        </Card>
      ) : (
        <>
          {latest.date !== todayKey() && <Body muted>Latest numbers from {shortLabel(latest.date)}.</Body>}
          {METRICS.map((metric) => (
            <MetricCard
              key={metric}
              metric={metric}
              latest={latest}
              med={result.baseline[metric]}
              recent={sparkDates.map((d) => byDate.get(d)?.[metric] ?? null)}
            />
          ))}
        </>
      )}

      {!result.flagged && !checkedInToday && latest && (
        <Button title="Check in anyway" variant="secondary" onPress={() => router.push('/check-in')} />
      )}
      <Text style={styles.footnote}>
        Your usual is the middle value of your last {THRESHOLDS.windowDays} days. Baseline describes changes; it
        doesn't diagnose anything.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  date: { fontSize: 14, color: colors.muted, marginTop: spacing.sm },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  greeting: { fontSize: 28, fontWeight: '700', color: colors.text },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  cardTitle: { fontSize: 15, fontWeight: '600', color: colors.muted, flexShrink: 1 },
  value: { fontSize: 30, fontWeight: '700', color: colors.text, marginTop: spacing.sm },
  range: { fontSize: 13, color: colors.muted, marginTop: 2 },
  banner: {
    backgroundColor: colors.accentBg,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.accent,
  },
  bannerTitle: { fontSize: 17, fontWeight: '700', color: colors.text, marginBottom: spacing.xs },
  bannerText: { fontSize: 15, color: colors.text, marginBottom: spacing.md },
  footnote: { fontSize: 12, lineHeight: 17, color: colors.muted, marginTop: spacing.sm },
});
