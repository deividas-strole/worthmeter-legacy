import { useState } from 'react';
import { ScrollView } from 'react-native';
import type { ResearchProps } from '../navigation/routes.ts';
import { usePreferences } from '../preferences/Preferences.tsx';
import { useCompanySearch } from '../research/useCompanySearch.ts';
import { Action, Card, CompanyList, Copy, Loading, RequestError, SearchField, screenContent } from '../ui/ResearchUI.tsx';

export function ResearchScreen({ navigation }: ResearchProps) {
  const [query, setQuery] = useState('');
  const { recent } = usePreferences();
  const { state, retry } = useCompanySearch(query, true);
  const valid = query.trim().length >= 1 && query.trim().length <= 100;
  const submit = () => { if (valid) navigation.navigate('Results', { initialQuery: query.trim() }); };
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={screenContent}>
      <Copy heading>WorthMeter</Copy>
      <Copy muted>Stock Fair Value</Copy>
      <Card>
        <Copy heading>Discover intrinsic value</Copy>
        <Copy>Explore company financials and estimate the fair value of a stock.</Copy>
        <Copy muted>Company data from SEC EDGAR</Copy>
      </Card>
      <SearchField value={query} onChange={setQuery} onSubmit={submit} />
      <Action label="Search companies" onPress={submit} disabled={!valid} />
      {state.status === 'loading' && <Loading label="Searching for companies" />}
      {state.status === 'error' && <RequestError error={state.error} retry={retry} />}
      {state.status === 'success' && <>
        <Copy heading>Suggestions</Copy>
        {state.data.stale && <Copy>These search results are out of date.</Copy>}
        {state.data.results.length ? <CompanyList companies={state.data.results} onSelect={item => navigation.navigate('Company', item)} />
          : <Copy muted>No matching companies.</Copy>}
      </>}
      <Copy heading>Recent research</Copy>
      {recent.length ? <>
        <CompanyList companies={recent} onSelect={item => navigation.navigate('Company', item)} />
        <Action label="Manage recent research" onPress={() => navigation.navigate('Settings')} />
      </> : <Copy muted>Companies you open will appear here.</Copy>}
      <Action label="New to valuation? Learn" onPress={() => navigation.navigate('Learn')} />
      <Copy muted>For education only. WorthMeter does not provide investment advice.</Copy>
    </ScrollView>
  );
}
