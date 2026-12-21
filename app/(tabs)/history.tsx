import { StyleSheet, Text, View } from 'react-native';
import { ChartLegend, MetricChart } from '../../src/components/MetricChart';
import { Body, Card, LoadingScreen, Notice, Pill, Screen } from '../../src/components/ui';
import { METRICS, computeBaseline, normalRange } from '../../src/lib/baseline';
import { addDays, dateRange, shortLabel, todayKey } from '../../src/lib/dates';
import { METRIC_TITLES, formatAxis, formatMetric } from '../../src/lib/format';
import { useUserData } from '../../src/lib/useUserData';
import { colors, spacing } from '../../src/theme';

const CHART_DAYS = 30;

export default function History() {
  const { days, checkIns, loading, refreshing, error, reload } = useUserData();

  if (loading) return <LoadingScreen />;

  const end = todayKey();
  const dates = dateRange(addDays(end, -(CHART_DAYS - 1)), end);
  const byDate = new Map(days.map((d) => [d.date, d]));
  const baseline = computeBaseline(days); // the same "usual" the Today screen uses
  const checkInDates = new Set(checkIns.map((c) => c.date));

  return (
    <Screen edges={[]} refreshing={refreshing} onRefresh={reload}>
      {error && <Notice>{error}</Notice>}
      <Body muted>The last {CHART_DAYS} days. The shaded band is your usual range right now.</Body>
      <ChartLegend />
      {METRICS.map((metric) => {
        const med = baseline[metric];
        return (
          <Card key={metric}>
            <View style={styles.titleRow}>
              <Text style={styles.title}>{METRIC_TITLES[metric]}</Text>
              {med != null && <Text style={styles.sub}>usual {formatMetric(metric, med)}</Text>}
            </View>
            <MetricChart
              points={dates.map((date) => ({ date, value: byDate.get(date)?.[metric] ?? null }))}
              band={med != null ? normalRange(metric, med) : null}
              checkInDates={checkInDates}
              formatValue={(v) => formatAxis(metric, v)}
            />
          </Card>
        );
      })}
      {checkIns.length > 0 && (
        <Card>
          <Text style={styles.title}>Recent check-ins</Text>
          {checkIns.slice(0, 10).map((c, i) => (
            <View key={c.id} style={[styles.checkIn, i > 0 && styles.divider]}>
              <View style={styles.checkInHeader}>
                <Text style={styles.checkInDate}>{shortLabel(c.date)}</Text>
                <Pill label={`Mood ${c.mood}/5`} tone="neutral" />
              </View>
              <Text style={styles.checkInSummary}>{c.summary}</Text>
            </View>
          ))}
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: spacing.sm },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  sub: { fontSize: 13, color: colors.muted },
  checkIn: { paddingVertical: spacing.sm + 2 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  checkInHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.xs },
  checkInDate: { fontSize: 14, fontWeight: '600', color: colors.text },
  checkInSummary: { fontSize: 14, lineHeight: 20, color: colors.text },
});
