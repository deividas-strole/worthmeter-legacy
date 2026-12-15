/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CompanyApiError, createCompanyApi, retryDeadline } from '../api/companies.ts';
import { readRecent, recordRecent } from '../preferences/history.ts';
import { loadSearch, searchDelay } from './useCompanySearch.ts';

// Fictional issuers and timestamps for deterministic API checks.
const first = { ticker: 'EXMP', cik: '0000000001', name: 'Example Corporation' };
const second = { ticker: 'EXMP', cik: '0000000002', name: 'Example Holdings' };
const stamp = '2026-03-01T12:00:00Z';
const searchData = { results: [first, second], retrievedAt: stamp, stale: false };
const profile = {
  ...second, sic: null, industry: null, currency: null, stale: false,
  coverage: { status: 'UNVERIFIED', reasons: [{ code: 'UNVERIFIED_LISTING', message: 'Listing coverage has not been verified.' }] },
  retrievedAt: { tickerDirectory: stamp, submissions: stamp },
};
const origin = 'https://worthmeter.example';

test('encodes search text and preserves backend order and same-ticker issuers', async () => {
  const api = createCompanyApi(origin, async url => {
    assert.equal(url, origin + '/api/v1/companies/search?q=One%20%26%20Two');
    return Response.json(searchData);
  });
  assert.deepEqual(await api.searchCompanies('  One & Two  ', new AbortController().signal), searchData);
});

test('distinguishes empty results, invalid JSON, and invalid configuration', async () => {
  const signal = new AbortController().signal;
  const empty = createCompanyApi(origin, async () => Response.json({ ...searchData, results: [] }));
  assert.deepEqual((await empty.searchCompanies('Z', signal)).results, []);
  const invalid = createCompanyApi(origin, async () => new Response('<html>'));
  await assert.rejects(invalid.searchCompanies('EXMP', signal), { code: 'INVALID_RESPONSE' });
  await assert.rejects(createCompanyApi(undefined).searchCompanies('EXMP', signal), { code: 'CONFIGURATION' });
  await assert.rejects(empty.searchCompanies(' ', signal), { code: 'INVALID_REQUEST' });
});

test('fetches by exact ticker and CIK and preserves each coverage status', async () => {
  const signal = new AbortController().signal;
  for (const status of ['SUPPORTED', 'UNSUPPORTED', 'UNVERIFIED']) {
    const api = createCompanyApi(origin, async url => {
      assert.equal(url, origin + '/api/v1/companies/EXMP/profile?cik=0000000002');
      return Response.json({ ...profile, coverage: { ...profile.coverage, status } });
    });
    assert.equal((await api.getCompanyProfile(second, signal)).coverage.status, status);
  }
  const wrongIssuer = createCompanyApi(origin, async () => Response.json(profile));
  await assert.rejects(wrongIssuer.getCompanyProfile(first, signal), { code: 'INVALID_RESPONSE' });
});

test('keeps 409 candidates and distinguishes missing company and provider errors', async () => {
  const signal = new AbortController().signal;
  const conflict = createCompanyApi(origin, async () => Response.json({
    code: 'AMBIGUOUS_TICKER', details: { candidates: [first, second] },
  }, { status: 409 }));
  await assert.rejects(conflict.getCompanyProfile(first, signal), { code: 'AMBIGUOUS_TICKER', candidates: [first, second] });
  const missing = createCompanyApi(origin, async () => new Response(null, { status: 404 }));
  await assert.rejects(missing.getCompanyProfile(first, signal), { code: 'COMPANY_NOT_FOUND' });
  const unavailable = createCompanyApi(origin, async () => new Response(null, { status: 503, headers: { 'Retry-After': '15' } }));
  await assert.rejects(unavailable.getCompanyProfile(first, signal),
    (error: unknown) => error instanceof CompanyApiError && error.code === 'UPSTREAM_UNAVAILABLE'
      && error.retryAt !== undefined && error.retryAt > Date.now());
});

test('handles both forms of Retry-After and network failures', async () => {
  const now = Date.parse(stamp);
  assert.equal(retryDeadline('15', now), now + 15_000);
  assert.equal(retryDeadline(new Date(now + 30_000).toUTCString(), now), now + 30_000);
  assert.equal(retryDeadline('invalid', now), undefined);
  const api = createCompanyApi(origin, async () => { throw new Error('network down'); });
  await assert.rejects(api.searchCompanies('EXMP', new AbortController().signal), { code: 'NETWORK' });
});

test('debounces suggestions and ignores a canceled search that resolves late', async () => {
  assert.equal(searchDelay('  E ', true), undefined);
  assert.equal(searchDelay('EX', true), 400);
  assert.equal(searchDelay('E', false), 0);
  assert.equal(searchDelay('X'.repeat(101), false), undefined);
  const previous = new AbortController();
  const latest = new AbortController();
  let resolveOld!: (data: typeof searchData) => void;
  const oldResponse = new Promise<typeof searchData>(resolve => { resolveOld = resolve; });
  const published: unknown[] = [];
  const oldRequest = loadSearch('EX', previous.signal, state => published.push(state), () => oldResponse);
  previous.abort();
  await loadSearch('EXMP', latest.signal, state => published.push(state), async () => searchData);
  resolveOld({ ...searchData, results: [first] });
  await oldRequest;
  assert.deepEqual(published, [{ status: 'success', data: searchData }]);
});

test('keeps at most five unique ticker and CIK pairs and tolerates malformed storage', () => {
  const history = [first, second, ...['3', '4', '5', '6'].map(id => ({ ...first, cik: id.padStart(10, '0') }))];
  assert.deepEqual(readRecent([...history, null]).map(item => item.cik), history.slice(0, 5).map(item => item.cik));
  assert.deepEqual(readRecent({}), []);
  const updated = recordRecent(history, { ...second, name: 'Updated Example Holdings' });
  assert.equal(updated.length, 5);
  assert.equal(updated[0]?.name, 'Updated Example Holdings');
  assert.equal(updated.filter(item => item.cik === second.cik).length, 1);
  assert.equal(updated[1]?.cik, first.cik);
});
