import Decimal from 'decimal.js';
import type { AnnualMetric, AnnualRow } from '../api/financials.ts';
import { createInitialScenarios, type ScenarioAssumptions, type ScenarioSet } from './dcf.ts';

const ExactDecimal = Decimal.clone({ precision: 40 });
export const scenarioNames = ['bear', 'base', 'bull'] as const;
export type ScenarioName = typeof scenarioNames[number];
export const scenarioLabels = { bear: 'Bear', base: 'Base', bull: 'Bull' };
export type HistoryMetric = Exclude<AnnualMetric, 'debtProceeds' | 'debtRepayments'> | 'netBorrowing';
export const historicalMetrics: Record<HistoryMetric, string> = {
  reportedFreeCashFlow: 'Historical free cash flow', operatingCashFlow: 'Operating cash flow',
  capitalExpenditures: 'Capital expenditures', estimatedFcfe: 'Estimated historical FCFE', netBorrowing: 'Net borrowing',
};

export function historyValue(row: AnnualRow, metric: HistoryMetric): string | null {
  if (metric !== 'netBorrowing') return row[metric]?.amount ?? null;
  if (!row.debtProceeds || !row.debtRepayments) return null;
  return new ExactDecimal(row.debtProceeds.amount).minus(row.debtRepayments.amount).toFixed();
}

export function formatAmount(value: string | null, usd = true): string {
  if (value === null) return '—';
  if (usd && /^-?0(?:\.0+)?$/.test(value)) return '$0.00';
  const negative = value.startsWith('-');
  const [whole, fraction] = (negative ? value.slice(1) : value).split('.');
  return (negative ? '−' : '') + (usd ? '$' : '') + whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
    + (fraction === undefined ? '' : '.' + fraction);
}

export function formatEstimate(value: string): string {
  return formatAmount(new ExactDecimal(value).toFixed(2, Decimal.ROUND_HALF_UP));
}

export function periodLabel(row: AnnualRow): string {
  return row.fiscalYear === null ? row.periodEnd : 'FY ' + row.fiscalYear;
}

export function historyWindow(rows: AnnualRow[], years: 5 | 10): AnnualRow[] {
  const latest = rows[rows.length - 1];
  if (!latest) return [];
  const firstYear = Number(latest.periodEnd.slice(0, 4)) - years + 1;
  return rows.filter(row => Number(row.periodEnd.slice(0, 4)) >= firstYear).slice(-years);
}

export type PlotPoint = { label: string; amount: string | null; periodEnd?: string };
export function historyPoints(rows: AnnualRow[], metric: HistoryMetric): PlotPoint[] {
  return rows.flatMap((row, index) => {
    const point = { label: periodLabel(row), amount: historyValue(row, metric), periodEnd: row.periodEnd };
    const previous = rows[index - 1];
    return previous && Date.parse(row.periodEnd) - Date.parse(previous.periodEnd) > 550 * 86_400_000
      ? [{ label: 'Reporting gap', amount: null }, point] : [point];
  });
}

export function gaugePosition(bear: string, base: string, bull: string): number | null {
  const low = new ExactDecimal(bear);
  const mid = new ExactDecimal(base);
  const high = new ExactDecimal(bull);
  if (!high.gt(low) || mid.lt(low) || mid.gt(high)) return null;
  return mid.minus(low).div(high.minus(low)).toNumber();
}

export function plotScale(amounts: string[]) {
  const min = ExactDecimal.min(0, ...amounts);
  const max = ExactDecimal.max(0, ...amounts);
  const span = max.minus(min);
  return (value: string) => span.isZero() ? 0 : new ExactDecimal(value).minus(min).div(span).toNumber();
}

export function forecastShare(forecastPresentValue: string, equityValue: string): string {
  return new ExactDecimal(forecastPresentValue).div(equityValue).toFixed();
}

export function percentage(fraction: string, complement = false): string {
  const value = new ExactDecimal(fraction);
  return (complement ? new ExactDecimal(1).minus(value) : value).times(100).toFixed(1) + '%';
}

export function editScenario(scenarios: ScenarioSet, mode: 'standard' | 'advanced', scenario: ScenarioName,
    field: keyof ScenarioAssumptions, value: string): ScenarioSet {
  if (mode === 'standard') return createInitialScenarios({ ...scenarios.base, [field]: value });
  return { ...scenarios, [scenario]: { ...scenarios[scenario], [field]: value } };
}
