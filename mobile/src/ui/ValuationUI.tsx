import { useTheme } from '@react-navigation/native';
import { Pressable, Text, View } from 'react-native';
import { useCompanySession } from '../valuation/CompanySession.tsx';
import { formatAmount } from '../valuation/presentation.ts';
import { Action, Card, Copy, Loading, RequestError } from './ResearchUI.tsx';

export function Options<T extends string>({ options, selected, onSelect }: {
  options: readonly { value: T; label: string }[]; selected: T; onSelect: (value: T) => void;
}) {
  const { colors } = useTheme();
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
    {options.map(({ value, label }) => <Pressable key={value} accessibilityRole="button"
      accessibilityState={{ selected: selected === value }} onPress={() => onSelect(value)}
      style={{ minHeight: 48, minWidth: 48, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 6,
        borderRadius: 8, borderWidth: selected === value ? 2 : 1,
        borderColor: selected === value ? colors.primary : '#64748B', backgroundColor: colors.card }}>
      <Text style={{ fontSize: 16, color: colors.text, fontWeight: selected === value ? '700' : '400' }}>{label}</Text>
    </Pressable>)}
  </View>;
}

export function CompanyHeading() {
  const { identity } = useCompanySession();
  return <><Copy heading>{identity.ticker}</Copy><Copy>{identity.name}</Copy></>;
}

export function FinancialStatus({ canRefresh = false }: { canRefresh?: boolean }) {
  const { data, financials, offline, expired, sharesExpired } = useCompanySession();
  return <>
    {offline && <Copy>{data ? 'Offline. Showing the financial data loaded for this session.' : 'Offline. Connect to load financial data.'}</Copy>}
    {financials.loading && <Loading label={data ? 'Refreshing financial data' : 'Loading financial data'} />}
    {financials.error && !offline && <RequestError error={financials.error} retry={financials.refresh} />}
    {expired && <Copy>Financial data has expired. Refresh before using the valuation.</Copy>}
    {sharesExpired && <Copy>The verified share count is outside the permitted date window. Refresh before using the valuation.</Copy>}
    {data && <Copy muted>Company facts retrieved {new Date(data.retrievedAt.companyFacts).toLocaleString()} ·
      Submissions retrieved {new Date(data.retrievedAt.submissions).toLocaleString()}</Copy>}
    {canRefresh && !financials.error && <Action label="Refresh financials" onPress={financials.refresh} disabled={offline || financials.loading} />}
  </>;
}

export function UnavailableValuation() {
  const { data, estimates, expired, sharesExpired } = useCompanySession();
  if (!data || estimates) return null;
  const state = data.valuation;
  return <Card>
    <Copy heading>Valuation unavailable</Copy>
    {state.status === 'unavailable' && state.reasons.map(reason => <Copy key={reason.code}>{reason.message}</Copy>)}
    {state.status === 'invalid' && <Copy>{state.reason.message}</Copy>}
    {state.status === 'ready' && !expired && !sharesExpired && <Copy>Verified valuation inputs are currently unavailable.</Copy>}
  </Card>;
}

export function ValuationInputsCard() {
  const { inputs } = useCompanySession();
  if (!inputs) return null;
  return <Card>
    <Copy heading>Fixed valuation inputs</Copy>
    <Copy>Median FCFE {formatAmount(inputs.baseFcfe.amount)} USD</Copy>
    <Copy muted>Fiscal periods ended {inputs.baseFcfe.periodEnds.join(', ')}</Copy>
    <Copy>{formatAmount(inputs.sharesOutstanding.amount, false)} common shares · {inputs.sharesOutstanding.asOf}</Copy>
    <Copy>Valuation date {inputs.valuationDate} · Five-year forecast</Copy>
    <Copy muted>Method {inputs.methodVersion}</Copy>
  </Card>;
}
