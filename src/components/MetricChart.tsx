// A small line chart drawn with react-native-svg (no chart library needed).
// Shows one metric over the days given, with the usual range shaded and an
// orange dot on each day the user checked in.

import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { shortLabel } from '../lib/dates';
import { colors, spacing } from '../theme';

export interface ChartPoint {
  date: string;
  value: number | null;
}

const HEIGHT = 170;
const PAD = { top: 12, right: 12, bottom: 24, left: 52 };

export function MetricChart({
  points,
  band,
  checkInDates,
  formatValue,
}: {
  points: ChartPoint[];
  band: { low: number; high: number } | null;
  checkInDates: Set<string>;
  formatValue: (v: number) => string;
}) {
  const [width, setWidth] = useState(0);
  const values = points.map((p) => p.value).filter((v): v is number => v != null);

  if (values.length === 0) {
    return <Text style={styles.empty}>No data for this period yet.</Text>;
  }

  // Y axis covers the data and the band, with a little breathing room.
  let min = Math.min(...values, ...(band ? [band.low] : []));
  let max = Math.max(...values, ...(band ? [band.high] : []));
  if (max === min) {
    max += 1;
    min -= 1;
  }
  const padY = (max - min) * 0.1;
  min -= padY;
  max += padY;

  const plotW = Math.max(width - PAD.left - PAD.right, 1);
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (points.length === 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
  const y = (v: number) => PAD.top + (1 - (v - min) / (max - min)) * plotH;

  // Build the line, lifting the pen over missing days instead of drawing through them.
  let d = '';
  let penDown = false;
  points.forEach((p, i) => {
    if (p.value == null) {
      penDown = false;
      return;
    }
    d += `${penDown ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)} `;
    penDown = true;
  });

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: HEIGHT }}>
      {width > 0 && (
        <Svg width={width} height={HEIGHT}>
          {band && (
            <Rect
              x={PAD.left}
              y={y(band.high)}
              width={plotW}
              height={Math.max(y(band.low) - y(band.high), 0)}
              fill={colors.band}
            />
          )}
          <Line x1={PAD.left} y1={PAD.top + plotH} x2={PAD.left + plotW} y2={PAD.top + plotH} stroke={colors.border} />
          <SvgText x={PAD.left - 6} y={PAD.top + 10} fontSize={10} fill={colors.muted} textAnchor="end">
            {formatValue(max)}
          </SvgText>
          <SvgText x={PAD.left - 6} y={PAD.top + plotH} fontSize={10} fill={colors.muted} textAnchor="end">
            {formatValue(min)}
          </SvgText>
          <Path d={d} stroke={colors.line} strokeWidth={2} fill="none" />
          {points.map((p, i) =>
            p.value != null ? (
              <Circle key={p.date} cx={x(i)} cy={y(p.value)} r={i === points.length - 1 ? 4 : 2} fill={colors.line} />
            ) : null,
          )}
          {points.map((p, i) =>
            checkInDates.has(p.date) ? (
              <Circle
                key={`c-${p.date}`}
                cx={x(i)}
                cy={p.value != null ? y(p.value) : PAD.top + plotH}
                r={5}
                fill={colors.accent}
                stroke="#fff"
                strokeWidth={1.5}
              />
            ) : null,
          )}
          <SvgText x={PAD.left} y={HEIGHT - 6} fontSize={10} fill={colors.muted}>
            {shortLabel(points[0].date)}
          </SvgText>
          <SvgText x={PAD.left + plotW} y={HEIGHT - 6} fontSize={10} fill={colors.muted} textAnchor="end">
            {shortLabel(points[points.length - 1].date)}
          </SvgText>
        </Svg>
      )}
    </View>
  );
}

/**
 * Tiny trend line for the Today cards: the last couple of weeks, with the usual band
 * shaded. No labels; the card around it gives the numbers.
 */
export function Sparkline({ values, band }: { values: (number | null)[]; band: { low: number; high: number } | null }) {
  const [width, setWidth] = useState(0);
  const height = 44;
  const known = values.filter((v): v is number => v != null);
  if (known.length < 2) return null;

  let min = Math.min(...known, ...(band ? [band.low] : []));
  let max = Math.max(...known, ...(band ? [band.high] : []));
  if (max === min) {
    max += 1;
    min -= 1;
  }
  const x = (i: number) => 3 + (i / (values.length - 1)) * (width - 6);
  const y = (v: number) => 4 + (1 - (v - min) / (max - min)) * (height - 8);

  let d = '';
  let penDown = false;
  values.forEach((v, i) => {
    if (v == null) {
      penDown = false;
      return;
    }
    d += `${penDown ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)} `;
    penDown = true;
  });
  const lastIndex = values.length - 1;
  const last = values[lastIndex];

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height, marginTop: spacing.sm }}>
      {width > 0 && (
        <Svg width={width} height={height}>
          {band && (
            <Rect x={0} y={y(band.high)} width={width} height={Math.max(y(band.low) - y(band.high), 0)} rx={4} fill={colors.band} />
          )}
          <Path d={d} stroke={colors.line} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
          {last != null && <Circle cx={x(lastIndex)} cy={y(last)} r={4} fill={colors.line} stroke="#fff" strokeWidth={1.5} />}
        </Svg>
      )}
    </View>
  );
}

export function ChartLegend() {
  return (
    <View style={styles.legend}>
      <View style={[styles.swatch, { backgroundColor: colors.band }]} />
      <Text style={styles.legendText}>Your usual range</Text>
      <View style={[styles.dot, { backgroundColor: colors.accent }]} />
      <Text style={styles.legendText}>Check-in</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { color: colors.muted, paddingVertical: spacing.md },
  legend: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md, flexWrap: 'wrap' },
  swatch: { width: 16, height: 10, borderRadius: 2, marginRight: 6 },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 6, marginLeft: spacing.md },
  legendText: { color: colors.muted, fontSize: 13 },
});
