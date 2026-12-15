import { useState } from 'react';
import { ScrollView } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { CompanyRoutes } from '../navigation/routes.ts';
import { annualMetrics } from '../api/financials.ts';
import { FinancialPlot } from '../ui/FinancialCharts.tsx';
import { Action, Card, Copy, screenContent } from '../ui/ResearchUI.tsx';
import { CompanyHeading, FinancialStatus, Options } from '../ui/ValuationUI.tsx';
import { useCompanySession } from '../valuation/CompanySession.tsx';
import { formatAmount, historicalMetrics, historyPoints, historyValue, historyWindow, periodLabel,
  type HistoryMetric } from '../valuation/presentation.ts';

const yearsOptions = [{ value: '5', label: '5 years' }, { value: '10', label: '10 years' }] as const;
const displayOptions = [{ value: 'chart', label: 'Chart' }, { value: 'table', label: 'Data table' }] as const;
const metricOptions = Object.entries(historicalMetrics).map(([value, label]) => ({ value: value as HistoryMetric, label }));

export function HistoricalFinancialsScreen({ navigation }: NativeStackScreenProps<CompanyRoutes, 'History'>) {
  const { data } = useCompanySession();
  const [years, setYears] = useState<'5' | '10'>('5');
  const [display, setDisplay] = useState<'chart' | 'table'>('chart');
  const [metric, setMetric] = useState<HistoryMetric>('reportedFreeCashFlow');
  const [selected, setSelected] = useState<string>();
  const rows = historyWindow(data?.annualCashFlows ?? [], years === '5' ? 5 : 10);
  const row = rows.find(period => period.periodEnd === selected) ?? rows[rows.length - 1];
  return <ScrollView contentContainerStyle={screenContent}>
    <CompanyHeading />
    <FinancialStatus canRefresh />
    {data && <>
      {data.warnings.map(warning => <Copy key={warning.code}>{warning.message}</Copy>)}
      {row ? <>
        <Options options={yearsOptions} selected={years} onSelect={setYears} />
        <Options options={metricOptions} selected={metric} onSelect={setMetric} />
        <Card>
          <Copy heading>{historicalMetrics[metric]}</Copy>
          <Copy>{periodLabel(row)} · {formatAmount(historyValue(row, metric))} USD</Copy>
          <Copy muted>{rows.filter(period => historyValue(period, metric) !== null).length} of {rows.length} returned periods have this value.</Copy>
          {metric === 'reportedFreeCashFlow' && <Copy muted>Operating cash flow less capital expenditures.</Copy>}
          <Options options={displayOptions} selected={display} onSelect={setDisplay} />
          {display === 'chart' ? <FinancialPlot points={historyPoints(rows, metric)} selected={row.periodEnd} onSelect={setSelected} />
            : [...rows].reverse().map(period => <Copy key={period.periodEnd}>{periodLabel(period)} · ended {period.periodEnd} ·
              {' '}{formatAmount(historyValue(period, metric))}</Copy>)}
          <Copy muted>Amounts in USD. A dash indicates missing data.</Copy>
        </Card>
        <Copy heading>Inspect a fiscal period</Copy>
        <Options options={[...rows].reverse().map(period => ({ value: period.periodEnd, label: periodLabel(period) }))}
          selected={row.periodEnd} onSelect={setSelected} />
        <Card>
          <Copy heading>{periodLabel(row)} breakdown</Copy>
          <Copy>{row.periodStart} to {row.periodEnd}</Copy>
          {Object.entries(annualMetrics).map(([key, label]) => <Copy key={key}>{label} ·
            {' '}{formatAmount(row[key as keyof typeof annualMetrics]?.amount ?? null)}</Copy>)}
          <Copy>Net borrowing · {formatAmount(historyValue(row, 'netBorrowing'))}</Copy>
          {row.warnings.map(warning => <Copy key={warning.code}>{warning.message}</Copy>)}
          <Action label="View sources for this fiscal period" onPress={() => navigation.navigate('CompanySources', { periodEnd: row.periodEnd })} />
        </Card>
      </> : <Copy>No annual financial periods are available.</Copy>}
      {data.balances.length > 0 && <Card>
        <Copy heading>Dated financial facts</Copy>
        {data.balances.map(item => <Copy key={item.label}>{item.label} · {formatAmount(item.amount, item.unit === 'USD')}
          {' '}· {item.asOf}</Copy>)}
      </Card>}
    </>}
  </ScrollView>;
}
