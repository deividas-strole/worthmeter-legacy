import { useState } from 'react';
import { ScrollView } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { annualMetrics, type AnnualRow, type ReportedFact } from '../api/financials.ts';
import { resolveDerivedSources, type DerivedMetric } from '../api/provenance.ts';
import type { CompanyRoutes } from '../navigation/routes.ts';
import { Expandable, OfficialLink } from '../ui/EducationUI.tsx';
import { Card, Copy, screenContent } from '../ui/ResearchUI.tsx';
import { CompanyHeading, FinancialStatus, Options } from '../ui/ValuationUI.tsx';
import { useCompanySession } from '../valuation/CompanySession.tsx';
import { formatAmount, periodLabel } from '../valuation/presentation.ts';

const reported = ['operatingCashFlow', 'capitalExpenditures', 'debtProceeds', 'debtRepayments'] as const;
const derived = ['reportedFreeCashFlow', 'estimatedFcfe'] as const;

function ReportedSource({ label, fact, unit = 'USD' }: { label: string; fact: ReportedFact | null; unit?: 'USD' | 'shares' }) {
  if (!fact) return <Copy muted>Amount and source unavailable.</Copy>;
  const source = fact.provenance;
  return <>
    <Copy>{formatAmount(fact.amount, unit === 'USD')} {unit}</Copy>
    {source ? <>
      <Copy>Form {source.form ?? 'unavailable'} · Filed {source.filedAt ?? 'unavailable'}</Copy>
      <Copy>Accession {source.accessionNumber ?? 'unavailable'}</Copy>
      <Copy>Observation dates {source.periodStart ?? 'unavailable'} to {source.periodEnd ?? 'unavailable'}</Copy>
      <Copy>Taxonomy {source.taxonomy ?? 'unavailable'} · Concept {source.concept ?? 'unavailable'}</Copy>
      <Copy>Observation retrieved {source.retrievedAt ? new Date(source.retrievedAt).toLocaleString() : 'unavailable'}</Copy>
      <OfficialLink label={'Open SEC filing for ' + label} url={source.filingUrl} />
      <OfficialLink label={'Open SEC source data for ' + label} url={source.sourceUrl} />
      {source.reviewSourceUrl && <Copy muted>Review evidence reference: {source.reviewSourceUrl}</Copy>}
    </> : <Copy muted>Filing metadata unavailable.</Copy>}
  </>;
}

function DerivedSource({ row, metric }: { row: AnnualRow; metric: DerivedMetric }) {
  const fact = row[metric];
  if (!fact) return <Copy muted>Amount and source unavailable.</Copy>;
  const { complete, parts } = resolveDerivedSources(row, metric);
  return <>
    <Copy>{formatAmount(fact.amount)} USD</Copy>
    <Copy muted>{metric === 'reportedFreeCashFlow'
      ? 'Operating cash flow less capital expenditures.'
      : 'Operating cash flow less capital expenditures, plus debt proceeds, less principal repayments.'}</Copy>
    {!complete && <Copy muted>Some input source details are unavailable.</Copy>}
    {parts.map(({ key, fact: input }) => <Expandable key={key} title={annualMetrics[key]}>
      <ReportedSource label={annualMetrics[key]} fact={input} />
    </Expandable>)}
  </>;
}

export function CompanySourcesScreen({ route }: NativeStackScreenProps<CompanyRoutes, 'CompanySources'>) {
  const { data, inputs, rate } = useCompanySession();
  const { periodEnd, valuation } = route.params ?? {};
  const [selected, setSelected] = useState(periodEnd);
  const rows = data?.annualCashFlows ?? [];
  const row = rows.find(item => item.periodEnd === selected) ?? rows[rows.length - 1];
  const shares = data?.balances.find(item => item.key === 'sharesOutstanding');
  return <ScrollView contentContainerStyle={screenContent}>
    <CompanyHeading />
    <FinancialStatus />
    {data && <>
      <Copy muted>Financial response as of {data.asOf}. Filing and retrieval dates are shown separately below.</Copy>
      {data.warnings.map(warning => <Copy key={warning.code}>{warning.message}</Copy>)}
      {valuation && inputs && <Card>
        <Copy heading>Valuation input sources</Copy>
        <Copy>Valuation date {inputs.valuationDate} · {inputs.methodVersion}</Copy>
        <Copy>Median base FCFE {formatAmount(inputs.baseFcfe.amount)} USD</Copy>
        {inputs.baseFcfe.periodEnds.map(end => {
          const period = rows.find(item => item.periodEnd === end);
          return <Expandable key={end} title={'FCFE for period ended ' + end}>
            {period ? <DerivedSource row={period} metric="estimatedFcfe" /> : <Copy>Period source unavailable.</Copy>}
          </Expandable>;
        })}
        <Expandable title={'Common shares as of ' + inputs.sharesOutstanding.asOf}>
          <ReportedSource label="Common shares" fact={shares ?? null} unit="shares" />
        </Expandable>
      </Card>}
      {row ? <>
        <Copy heading>Select a filing period</Copy>
        <Options options={[...rows].reverse().map(item => ({ value: item.periodEnd, label: periodLabel(item) }))}
          selected={row.periodEnd} onSelect={setSelected} />
        <Card key={row.periodEnd}>
          <Copy heading>{periodLabel(row)} sources</Copy>
          <Copy>Fiscal period {row.periodStart} to {row.periodEnd}</Copy>
          {row.warnings.map(warning => <Copy key={warning.code}>{warning.message}</Copy>)}
          {reported.map(metric => <Expandable key={metric} title={annualMetrics[metric]}>
            <ReportedSource label={annualMetrics[metric]} fact={row[metric]} />
          </Expandable>)}
          {derived.map(metric => <Expandable key={metric} title={annualMetrics[metric]}><DerivedSource row={row} metric={metric} /></Expandable>)}
        </Card>
      </> : <Copy>No annual filing observations are available.</Copy>}
      {data.balances.length > 0 && <Card>
        <Copy heading>Dated financial sources</Copy>
        {data.balances.map(item => <Expandable key={item.key} title={item.label + ' as of ' + item.asOf}>
          <ReportedSource label={item.label} fact={item} unit={item.unit} />
        </Expandable>)}
      </Card>}
    </>}
    {rate && <Card>
      <Copy heading>U.S. Treasury 10-year reference</Copy>
      <Copy>{rate.ratePercent}% · Observation {rate.observationDate}</Copy>
      <Copy muted>Retrieved {new Date(rate.retrievedAt).toLocaleString()}</Copy>
      <OfficialLink label="Open Treasury yield source" url={rate.sourceUrl} />
    </Card>}
  </ScrollView>;
}
