import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CompanyApiError, companyApi, type CompanyIdentity, type CompanyProfile } from '../api/companies.ts';
import type { CompanyRoutes } from '../navigation/routes.ts';
import { usePreferences } from '../preferences/Preferences.tsx';
import { Action, Card, CompanyList, Copy, Loading, RequestError, screenContent } from '../ui/ResearchUI.tsx';
import { FinancialPlot, WorthMeterGauge } from '../ui/FinancialCharts.tsx';
import { FinancialStatus, UnavailableValuation } from '../ui/ValuationUI.tsx';
import { useCompanySession } from '../valuation/CompanySession.tsx';
import { formatAmount, historyPoints, historyWindow } from '../valuation/presentation.ts';
import { Disclaimer } from '../ui/EducationUI.tsx';

export function CompanyOverviewScreen({ identity, navigation, selectIssuer }:
  NativeStackScreenProps<CompanyRoutes, 'Overview'> & {
    identity: CompanyIdentity; selectIssuer: (candidate: CompanyIdentity) => void;
  }) {
  const { data, estimates, inputs, offline, scenarios } = useCompanySession();
  const { addRecent } = usePreferences();
  const [attempt, setAttempt] = useState(0);
  const [profile, setProfile] = useState<CompanyProfile>();
  const [error, setError] = useState<CompanyApiError>();
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (offline) { setLoading(false); return; }
    const controller = new AbortController();
    setLoading(true);
    setError(undefined);
    companyApi.getCompanyProfile(identity, controller.signal).then(data => {
      if (!controller.signal.aborted) {
        setProfile(data);
        addRecent(data);
      }
    }).catch((failure: unknown) => {
      if (!controller.signal.aborted) setError(failure instanceof CompanyApiError ? failure : new CompanyApiError('NETWORK'));
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [identity, attempt, addRecent, offline]);

  function refresh() {
    setError(undefined);
    setLoading(true);
    setAttempt(value => value + 1);
  }
  const preview = historyWindow(data?.annualCashFlows ?? [], 5);
  const latest = preview[preview.length - 1];
  const coverageLabels = { SUPPORTED: 'Listing supported', UNSUPPORTED: 'Listing outside coverage', UNVERIFIED: 'Listing coverage unverified' };
  return <ScrollView contentContainerStyle={screenContent}>
    <Copy heading>{profile?.ticker ?? identity.ticker}</Copy>
    <Copy>{profile?.name ?? identity.name}</Copy>
    <Copy muted>CIK {identity.cik}</Copy>
    {loading && <Loading label={profile ? 'Refreshing company profile' : 'Loading company profile'} />}
    {error?.code === 'AMBIGUOUS_TICKER' ? <Card>
      <Copy heading>Choose an issuer</Copy>
      <CompanyList companies={error.candidates} showCik onSelect={selectIssuer} />
    </Card> : error && !offline && <RequestError error={error} retry={refresh} />}
    {profile && <>
      {(error || profile.stale) && <Copy>Showing the previously retrieved profile.</Copy>}
      <Card>
        <Copy heading>{coverageLabels[profile.coverage.status]}</Copy>
        {profile.coverage.reasons.map(reason => <Copy key={reason.code}>{reason.message}</Copy>)}
        <Copy muted>Valuation eligibility requires a separate financial review.</Copy>
      </Card>
      {(profile.industry || profile.currency || profile.sic) && <Card>
        <Copy heading>Company details</Copy>
        {!!profile.industry && <Copy>{profile.industry}</Copy>}
        {!!profile.currency && <Copy>Reporting currency {profile.currency}</Copy>}
        {!!profile.sic && <Copy>SIC {profile.sic}</Copy>}
      </Card>}
      <Card>
        <Copy heading>Data sources and freshness</Copy>
        <Copy>SEC EDGAR ticker directory and company submissions</Copy>
        <View>
          <Copy muted>Directory retrieved {new Date(profile.retrievedAt.tickerDirectory).toLocaleString()}</Copy>
          <Copy muted>Submissions retrieved {new Date(profile.retrievedAt.submissions).toLocaleString()}</Copy>
        </View>
      </Card>
      {!error && <Action label="Refresh company profile" onPress={refresh} disabled={loading || offline} />}
    </>}
    <FinancialStatus canRefresh />
    {estimates ? <WorthMeterGauge results={estimates} /> : <UnavailableValuation />}
    {inputs && <>
      <Copy>Base assumptions · Growth {scenarios.base.forecastGrowth}% · Cost of equity {scenarios.base.costOfEquity}%
        {' '}· Terminal growth {scenarios.base.terminalGrowth}%</Copy>
      <Action label="Explore valuation" onPress={() => navigation.navigate('Calculator')} />
    </>}
    {latest && <Card>
      <Copy heading>Historical free cash flow</Copy>
      <Copy muted>USD · Operating cash flow less capital expenditures</Copy>
      <FinancialPlot points={historyPoints(preview, 'reportedFreeCashFlow')} />
      <Copy>Latest period ended {latest.periodEnd} · {formatAmount(latest.reportedFreeCashFlow?.amount ?? null)}</Copy>
      <Copy muted>{data?.annualCashFlows.length} annual periods available</Copy>
      {inputs && <>
        <Copy>Median FCFE {formatAmount(inputs.baseFcfe.amount)}</Copy>
        <Copy>{formatAmount(inputs.sharesOutstanding.amount, false)} common shares · {inputs.sharesOutstanding.asOf}</Copy>
      </>}
      <Action label="View historical financials" onPress={() => navigation.navigate('History')} />
    </Card>}
    {data && !latest && <Copy>No annual financial periods are available.</Copy>}
    {data && <Action label="View company data sources" onPress={() => navigation.navigate('CompanySources', undefined)} />}
    <Disclaimer />
  </ScrollView>;
}
