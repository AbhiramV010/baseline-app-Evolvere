import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BarChart, ChartDates, LINE_CHART_INSET, LineChart } from '../../src/components/MetricChart';
import { Body, Button, LoadingScreen, Notice, Screen, Title } from '../../src/components/ui';
import { METRICS, computeBaseline, isMetricOff, normalRange } from '../../src/lib/baseline';
import { addDays, dateRange, shortLabel, todayKey } from '../../src/lib/dates';
import { formatAxis, formatMetric } from '../../src/lib/format';
import { useSession } from '../../src/lib/session';
import type { MetricKey } from '../../src/lib/types';
import { useUserData } from '../../src/lib/useUserData';
import { colors, ripple, shape, spacing, type } from '../../src/theme';

const CHART_DAYS = 30;
const TABS: Record<MetricKey, string> = { sleepMin: 'Sleep', restingHr: 'Heart rate', hrv: 'HRV' };

export default function History() {
  const isManual = useSession().profile?.source === 'manual';
  const { days, checkIns, loading, refreshing, error, reload } = useUserData();
  // Today's cards open their own metric here.
  const params = useLocalSearchParams<{ metric?: MetricKey }>();
  const [metric, setMetric] = useState<MetricKey>('sleepMin');
  useEffect(() => {
    if (params.metric && METRICS.includes(params.metric)) setMetric(params.metric);
  }, [params.metric]);

  if (loading) return <LoadingScreen />;

  const end = todayKey();
  const byDate = new Map(days.map((d) => [d.date, d]));
  const usual = computeBaseline(days)[metric]; // the same "usual" the Today screen uses
  const checkInDates = new Set(checkIns.map((c) => c.date));
  const points = dateRange(addDays(end, -(CHART_DAYS - 1)), end).map((date) => {
    const value = byDate.get(date)?.[metric] ?? null;
    return { date, value, off: isMetricOff(metric, value, usual) };
  });
  const hasData = points.some((p) => p.value != null);
  const offDays = points.filter((p) => p.off).length;

  return (
    <Screen edges={['top']} refreshing={refreshing} onRefresh={reload}>
      <Title>History</Title>
      {error && <Notice>{error}</Notice>}

      <View style={styles.tabs} accessibilityRole="tablist">
        {METRICS.map((key) => (
          <Pressable
            key={key}
            accessibilityRole="tab"
            accessibilityState={{ selected: key === metric }}
            onPress={() => setMetric(key)}
            android_ripple={ripple}
            style={[styles.tab, key === metric && styles.tabActive]}
          >
            <Text style={[styles.tabText, key === metric && { color: colors.onPrimary }]}>{TABS[key]}</Text>
          </Pressable>
        ))}
      </View>

      {isManual && metric !== 'sleepMin' ? (
        <>
          <Body muted>Connect a device to see this.</Body>
          <Button title="Connect a device" variant="secondary" compact onPress={() => router.push('/connect')} />
        </>
      ) : !hasData ? (
        <Body muted>No readings in the last {CHART_DAYS} days.</Body>
      ) : (
        <>
          <Text style={styles.usual}>{formatMetric(metric, usual)}</Text>
          <Text style={styles.sub}>
            is your usual. {offDays === 0 ? 'No days' : offDays === 1 ? '1 day' : `${offDays} days`} off it in the last{' '}
            {CHART_DAYS}.
          </Text>
          {metric === 'sleepMin' ? (
            <BarChart points={points} usual={usual} height={240} />
          ) : (
            <LineChart
              points={points}
              band={usual != null ? normalRange(metric, usual) : null}
              formatValue={(v) => formatAxis(metric, v)}
            />
          )}
          <ChartDates points={points} checkInDates={checkInDates} inset={metric === 'sleepMin' ? 0 : LINE_CHART_INSET} />
          <Text style={styles.key}>
            {metric === 'sleepMin' ? 'Dashed line: your usual.' : 'Shaded: your usual range.'}{' '}
            {offDays > 0 && 'Bright days are off your usual. '}
            {checkIns.length > 0 && 'Dots below: check-ins.'}
          </Text>
        </>
      )}

      {checkIns.length > 0 && (
        <>
          <Text style={styles.section}>Check-ins</Text>
          {checkIns.slice(0, 10).map((c) => (
            <View key={c.id} style={styles.checkIn}>
              <View style={styles.checkInSide}>
                <Text style={styles.mood}>{c.mood}</Text>
                <Text style={styles.moodOf}>of 5</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.checkInDate}>{shortLabel(c.date)}{c.sample ? ' · Demo' : ''}</Text>
                <Text style={styles.checkInSummary}>{c.summary}</Text>
              </View>
            </View>
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.xl },
  tab: {
    flex: 1,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceContainerHigh,
    borderRadius: shape.md,
    overflow: 'hidden',
  },
  tabActive: { backgroundColor: colors.primary, borderRadius: shape.full },
  tabText: { ...type.bodySmall, color: colors.onSurfaceVariant },
  usual: { ...type.number, color: colors.onSurface },
  sub: { ...type.body, color: colors.onSurfaceVariant, marginBottom: spacing.lg },
  key: { ...type.caption, color: colors.onSurfaceVariant, marginTop: spacing.md },
  section: { ...type.heading, color: colors.onSurface, marginTop: spacing.xl, marginBottom: spacing.sm },
  checkIn: { flexDirection: 'row', gap: spacing.md, paddingVertical: spacing.md },
  checkInSide: { width: 40 },
  mood: { ...type.number, color: colors.primary },
  moodOf: { ...type.caption, color: colors.onSurfaceVariant },
  checkInDate: { ...type.strong, color: colors.onSurface, marginBottom: spacing.xs },
  checkInSummary: { ...type.bodySmall, color: colors.onSurfaceVariant },
});
