import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CompanyApiError, companyApi, type CompanyProfile } from '../api/companies.ts';
import type { RootRoutes } from '../navigation/routes.ts';
import { usePreferences } from '../preferences/Preferences.tsx';
import { Action, Card, CompanyList, Copy, Loading, RequestError, screenContent } from '../ui/ResearchUI.tsx';

export function CompanyOverviewScreen({ route, navigation }: NativeStackScreenProps<RootRoutes, 'Company'>) {
  const identity = route.params;
  const { addRecent } = usePreferences();
  const [attempt, setAttempt] = useState(0);
  const [profile, setProfile] = useState<CompanyProfile>();
  const [error, setError] = useState<CompanyApiError>();
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    companyApi.getCompanyProfile(identity, controller.signal).then(data => {
      if (!controller.signal.aborted) {
        setProfile(data);
        addRecent(data);
      }
    }).catch((failure: unknown) => {
      if (!controller.signal.aborted) setError(failure instanceof CompanyApiError ? failure : new CompanyApiError('NETWORK'));
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [identity, attempt, addRecent]);

  function refresh() {
    setError(undefined);
    setLoading(true);
    setAttempt(value => value + 1);
  }
  const coverageLabels = { SUPPORTED: 'Listing supported', UNSUPPORTED: 'Listing outside coverage', UNVERIFIED: 'Listing coverage unverified' };
  return <ScrollView contentContainerStyle={screenContent}>
    <Copy heading>{profile?.ticker ?? identity.ticker}</Copy>
    <Copy>{profile?.name ?? identity.name}</Copy>
    <Copy muted>CIK {identity.cik}</Copy>
    {loading && <Loading label={profile ? 'Refreshing company profile' : 'Loading company profile'} />}
    {error?.code === 'AMBIGUOUS_TICKER' ? <Card>
      <Copy heading>Choose an issuer</Copy>
      <CompanyList companies={error.candidates} showCik onSelect={item => navigation.replace('Company', item)} />
    </Card> : error && <RequestError error={error} retry={refresh} />}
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
      {!error && <Action label="Refresh company profile" onPress={refresh} disabled={loading} />}
    </>}
    {error?.code === 'COMPANY_NOT_FOUND' && <Action label="Back to search" onPress={() => navigation.goBack()} />}
  </ScrollView>;
}
