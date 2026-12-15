import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootRoutes } from '../navigation/routes.ts';
import { useCompanySearch } from '../research/useCompanySearch.ts';
import { Action, CompanyList, Copy, Loading, RequestError, SearchField, screenContent } from '../ui/ResearchUI.tsx';

export function SearchResultsScreen({ route, navigation }: NativeStackScreenProps<RootRoutes, 'Results'>) {
  const [draft, setDraft] = useState(route.params.initialQuery);
  const [query, setQuery] = useState(draft);
  const { state, retry } = useCompanySearch(query);
  const valid = draft.trim().length >= 1 && draft.trim().length <= 100;
  function submit() {
    if (!valid) return;
    const next = draft.trim();
    if (next === query) {
      if (state.status === 'error' && (state.error.retryAt ?? 0) > Date.now()) return;
      retry();
    } else setQuery(next);
  }
  const retryShown = state.status === 'error' && draft.trim() === query;
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={screenContent}>
    <SearchField value={draft} onChange={setDraft} onSubmit={submit} />
    <Action label="Search companies" onPress={submit} disabled={!valid || retryShown} />
    {state.status === 'loading' && <Loading label="Loading search results" />}
    {state.status === 'error' && <RequestError error={state.error} retry={retry} />}
    {state.status === 'success' && <>
      <View accessibilityLiveRegion="polite">
        <Copy heading>{state.data.results.length ? 'Results for ' + query : 'No companies found'}</Copy>
        <Copy muted>{state.data.results.length ? `${state.data.results.length} matches` : 'Try a different ticker or company name.'}</Copy>
        {state.data.stale && <Copy>These search results are out of date.</Copy>}
      </View>
      {!!state.data.results.length && <CompanyList companies={state.data.results} onSelect={item => navigation.navigate('Company', item)} />}
    </>}
  </ScrollView>;
}
