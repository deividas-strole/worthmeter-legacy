import { useEffect, useState } from 'react';
import { CompanyApiError, companyApi, type SearchResults } from '../api/companies.ts';

type SearchState =
  | { status: 'idle' | 'loading' }
  | { status: 'success'; data: SearchResults }
  | { status: 'error'; error: CompanyApiError };

export function searchDelay(query: string, suggestions: boolean): number | undefined {
  const length = query.trim().length;
  if (length < (suggestions ? 2 : 1) || length > 100) return;
  return suggestions ? 400 : 0;
}

export async function loadSearch(
  query: string,
  signal: AbortSignal,
  publish: (state: SearchState) => void,
  search = companyApi.searchCompanies,
) {
  try {
    const data = await search(query, signal);
    if (!signal.aborted) publish({ status: 'success', data });
  } catch (error) {
    if (!signal.aborted) publish({ status: 'error', error: error instanceof CompanyApiError ? error : new CompanyApiError('NETWORK') });
  }
}

export function useCompanySearch(query: string, suggestions = false) {
  const [attempt, setAttempt] = useState(0);
  const [response, setResponse] = useState<{ query: string; attempt: number; state: SearchState }>();
  const delay = searchDelay(query, suggestions);
  useEffect(() => {
    if (delay === undefined) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void loadSearch(query, controller.signal, state => setResponse({ query, attempt, state }));
    }, delay);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, delay, attempt]);

  const state: SearchState = delay === undefined ? { status: 'idle' }
    : response?.query === query && response.attempt === attempt ? response.state : { status: 'loading' };
  return { state, retry: () => setAttempt(current => current + 1) };
}
