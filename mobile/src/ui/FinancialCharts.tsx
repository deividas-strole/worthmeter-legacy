import { useTheme } from '@react-navigation/native';
import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Polyline, Rect, Stop } from 'react-native-svg';
import { type PlotPoint, gaugePosition, plotScale, scenarioLabels, scenarioNames } from '../valuation/presentation.ts';
import type { calculateScenarios } from '../valuation/dcf.ts';
import { Card, Copy } from './ResearchUI.tsx';

export type ScenarioResults = ReturnType<typeof calculateScenarios>;

export function WorthMeterGauge({ results }: { results: ScenarioResults }) {
  const theme = useTheme();
  const { bear, base, bull } = results;
  const position = results.range.status === 'ordered' && bear.status === 'calculated' &&
    base.status === 'calculated' && bull.status === 'calculated'
    ? gaugePosition(bear.valuePerShare, base.valuePerShare, bull.valuePerShare) : null;
  const angle = Math.PI * (1 - (position ?? 0));
  return <Card>
    <Copy heading>Estimated fair value per share</Copy>
    {base.status === 'calculated' && <Copy heading>USD ${base.displayValuePerShare}</Copy>}
    {position === null
      ? <Copy muted>{results.range.status === 'ordered' ? 'All three estimates coincide.'
        : results.range.reason === 'OUT_OF_ORDER' ? 'The scenario estimates are out of order.'
          : 'The range is unavailable until all three scenarios have valid assumptions.'}</Copy>
      : <View accessible={false} importantForAccessibility="no-hide-descendants">
        <Svg viewBox="0 0 280 138" width="100%" height={138}>
          <Defs><LinearGradient id="scenarioRange" x1="0%" x2="100%">
            <Stop offset="0" stopColor={theme.dark ? '#94A3B8' : '#475569'} />
            <Stop offset="0.5" stopColor={theme.colors.primary} />
            <Stop offset="1" stopColor={theme.dark ? '#2DD4BF' : '#0F766E'} />
          </LinearGradient></Defs>
          <Path d="M26 123 A114 114 0 0 1 254 123" stroke="url(#scenarioRange)" strokeWidth={12} fill="none" />
          <Line x1={140} y1={123} x2={140 + 94 * Math.cos(angle)} y2={123 - 94 * Math.sin(angle)}
            stroke={theme.colors.text} strokeWidth={4} strokeLinecap="round" />
          <Circle cx={140} cy={123} r={6} fill={theme.colors.text} />
        </Svg>
      </View>}
    {scenarioNames.map(name => {
      const result = results[name];
      return <Copy key={name}>{scenarioLabels[name]} {result.status === 'calculated'
        ? 'USD $' + result.displayValuePerShare : 'unavailable'}</Copy>;
    })}
    <Copy muted>Conditional estimates in USD. For education only.</Copy>
  </Card>;
}

export function FinancialPlot({ points, kind = 'bar', selected, onSelect, color }: {
  points: PlotPoint[]; kind?: 'bar' | 'line'; selected?: string; onSelect?: (periodEnd: string) => void; color?: string;
}) {
  const theme = useTheme();
  const [width, setWidth] = useState(280);
  const plotColor = color ?? (theme.dark ? '#2DD4BF' : '#0F766E');
  const scale = plotScale(points.flatMap(point => point.amount === null ? [] : [point.amount]));
  const height = 180;
  const padding = 16;
  const plotWidth = Math.max(1, width - 2 * padding);
  const column = plotWidth / Math.max(1, points.length);
  const x = (index: number) => padding + column * (index + 0.5);
  const y = (amount: string) => height - padding - scale(amount) * (height - 2 * padding);
  const baseline = y('0');
  const line = points.flatMap((point, index) => point.amount === null ? [] : [x(index) + ',' + y(point.amount)]);
  return <View onLayout={event => setWidth(event.nativeEvent.layout.width)}>
    <View accessible={false} importantForAccessibility="no-hide-descendants">
      <Svg width={width} height={height}>
        <Line x1={padding} x2={width - padding} y1={baseline} y2={baseline} stroke={theme.colors.text} />
        {kind === 'line' && <Polyline points={line.join(' ')} fill="none" stroke={plotColor} strokeWidth={3} strokeDasharray="5 4" />}
        {points.map((point, index) => {
          const id = point.periodEnd ?? index;
          const period = point.periodEnd;
          const coordinate = point.amount === null ? baseline : y(point.amount);
          if (point.amount === null) {
            return <Line key={id} x1={x(index) - 5} x2={x(index) + 5} y1={baseline - 7} y2={baseline - 7}
              stroke={theme.colors.text} strokeDasharray="2 2" strokeWidth={2} />;
          }
          if (kind === 'line' || coordinate === baseline) {
            return <Circle key={id} cx={x(index)} cy={coordinate} r={4} fill={plotColor}
              onPress={period && onSelect ? () => onSelect(period) : undefined} />;
          }
          return <Rect key={id} x={x(index) - column * 0.3} y={Math.min(baseline, coordinate)} width={column * 0.6}
            height={Math.max(1, Math.abs(baseline - coordinate))} fill={plotColor}
            stroke={period === selected && selected !== undefined ? theme.colors.text : undefined}
            strokeWidth={2} onPress={period && onSelect ? () => onSelect(period) : undefined} />;
        })}
      </Svg>
    </View>
    <Copy muted>{points.map(point => point.label).join(' · ')}</Copy>
    {kind === 'bar' && <Copy muted>Zero baseline · dot for zero · dash for missing data</Copy>}
  </View>;
}

export function ContributionBar({ fraction }: { fraction: string }) {
  const theme = useTheme();
  const width = Number(fraction) * 100;
  return <View accessible={false} importantForAccessibility="no-hide-descendants">
    <Svg width="100%" height={16} viewBox="0 0 100 16" preserveAspectRatio="none">
      <Rect width={width} height={16} fill={theme.colors.primary} />
      <Rect x={width} width={100 - width} height={16} fill={theme.dark ? '#2DD4BF' : '#0F766E'} />
    </Svg>
  </View>;
}
