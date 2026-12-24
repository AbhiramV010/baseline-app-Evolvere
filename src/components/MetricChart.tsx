// Charts drawn with react-native-svg (no chart library needed). Days off the usual are bright,
// other days muted, and labels sit on the usual range instead of a separate axis.

import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { shortLabel } from '../lib/dates';
import { colors, dataColors, fonts, shape, spacing, type } from '../theme';

export interface ChartPoint {
  date: string;
  value: number | null;
  off: boolean;
}

/** Bars measured from zero, with a dashed line at the usual value. Used for sleep. */
export function BarChart({ points, usual, height }: { points: ChartPoint[]; usual: number | null; height: number }) {
  const [width, setWidth] = useState(0);
  const max = Math.max(...points.map((p) => p.value ?? 0), usual ?? 0, 1);
  const slot = width / points.length;
  const barWidth = slot * 0.7;
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height }}>
      {width > 0 && (
        <Svg width={width} height={height}>
          {points.map((p, i) => {
            if (p.value == null) return null;
            const h = Math.max((p.value / max) * height, barWidth);
            return (
              <Rect
                key={p.date}
                x={i * slot + (slot - barWidth) / 2}
                y={height - h}
                width={barWidth}
                height={h}
                rx={barWidth / 2}
                fill={p.off ? dataColors.off : dataColors.usual}
              />
            );
          })}
          {usual != null && (
            <Line
              x1={0}
              x2={width}
              y1={height - (usual / max) * height}
              y2={height - (usual / max) * height}
              stroke={colors.onSurface}
              strokeWidth={1.5}
              strokeDasharray="2 6"
              strokeLinecap="round"
            />
          )}
        </Svg>
      )}
    </View>
  );
}

const HEIGHT = 240;
const LABEL_WIDTH = 56;

/** Line over the usual range, labelled at the edges of the range. */
export function LineChart({
  points,
  band,
  formatValue,
}: {
  points: ChartPoint[];
  band: { low: number; high: number } | null;
  formatValue: (v: number) => string;
}) {
  const [width, setWidth] = useState(0);
  const values = points.map((p) => p.value).filter((v): v is number => v != null);
  const min = Math.min(...values, ...(band ? [band.low] : []));
  const max = Math.max(...values, ...(band ? [band.high] : []));
  const range = max - min || 1;
  const plotWidth = Math.max(width - LABEL_WIDTH, 1);
  const x = (i: number) => 6 + (i / Math.max(points.length - 1, 1)) * (plotWidth - 12);
  const y = (v: number) => 12 + (1 - (v - min) / range) * (HEIGHT - 24);

  // Lift the pen over missing days instead of drawing through them.
  let d = '';
  let penDown = false;
  points.forEach((p, i) => {
    if (p.value != null) d += `${penDown ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)} `;
    penDown = p.value != null;
  });

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: HEIGHT }}>
      {width > 0 && (
        <Svg width={width} height={HEIGHT}>
          {band && (
            <>
              <Rect
                x={0}
                y={y(band.high)}
                width={plotWidth}
                height={y(band.low) - y(band.high)}
                rx={shape.md}
                fill={colors.surfaceContainerHigh}
              />
              {[band.high, band.low].map((edge) => (
                <SvgText
                  key={edge}
                  x={width}
                  y={y(edge) + 4}
                  fontSize={12}
                  fontFamily={fonts.text}
                  fill={colors.onSurfaceVariant}
                  textAnchor="end"
                >
                  {formatValue(edge)}
                </SvgText>
              ))}
            </>
          )}
          <Path d={d} stroke={colors.outline} strokeWidth={2.5} fill="none" strokeLinejoin="round" strokeLinecap="round" />
          {points.map((p, i) =>
            p.value != null && (p.off || i === points.length - 1) ? (
              <Circle key={p.date} cx={x(i)} cy={y(p.value)} r={5} fill={p.off ? dataColors.off : colors.onSurface} />
            ) : null,
          )}
        </Svg>
      )}
    </View>
  );
}

/** First and last date, with a mark under each check-in day. */
export function ChartDates({ points, checkInDates, inset = 0 }: { points: ChartPoint[]; checkInDates: Set<string>; inset?: number }) {
  return (
    <View style={{ marginRight: inset }}>
      <View style={styles.marks}>
        {points.map((p) => (
          <View key={p.date} style={styles.markSlot}>
            {checkInDates.has(p.date) && <View style={styles.mark} />}
          </View>
        ))}
      </View>
      <View style={styles.dates}>
        <Text style={styles.date}>{shortLabel(points[0].date)}</Text>
        <Text style={styles.date}>{shortLabel(points[points.length - 1].date)}</Text>
      </View>
    </View>
  );
}

export const LINE_CHART_INSET = LABEL_WIDTH;

const styles = StyleSheet.create({
  marks: { flexDirection: 'row', height: 8, marginTop: spacing.sm },
  markSlot: { flex: 1, alignItems: 'center' },
  mark: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.onSurface },
  dates: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xs },
  date: { ...type.caption, color: colors.onSurfaceVariant },
});
