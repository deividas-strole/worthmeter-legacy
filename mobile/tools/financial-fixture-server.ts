/// <reference types="node" />
import { createServer } from 'node:http';
import { financialFixture, fixtureIdentity } from './financial-fixture.ts';

// Serve fabricated data only. The app uses the same API contract as it does for live data.
const host = process.argv[2] ?? '127.0.0.1';
const expired = process.argv.includes('--expired');
const started = new Date();
createServer((request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost');
  const now = new Date();
  const stamp = started.toISOString();
  const dates = { tickerDirectory: stamp, submissions: stamp };
  function send(body: unknown, status = 200) {
    response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    response.end(JSON.stringify(body));
  }
  if (request.method !== 'GET') return send({}, 405);
  switch (url.pathname) {
    case '/api/v1/health': return send({ status: 'UP' });
    case '/api/v1/companies/search': {
      const q = url.searchParams.get('q')?.trim().toLowerCase() ?? '';
      const results = q && (fixtureIdentity.name.toLowerCase().includes(q) || fixtureIdentity.ticker.toLowerCase().includes(q))
        ? [fixtureIdentity] : [];
      return send({ results, retrievedAt: stamp, stale: false });
    }
    case '/api/v1/companies/EXMP/profile':
      if (url.searchParams.get('cik') !== fixtureIdentity.cik) break;
      return send({ ...fixtureIdentity, sic: null, industry: 'Development fixture', currency: 'USD',
        coverage: { status: 'SUPPORTED', reasons: [] }, retrievedAt: dates, stale: false });
    case '/api/v1/companies/EXMP/financials': {
      if (url.searchParams.get('cik') !== fixtureIdentity.cik) break;
      const fixture = financialFixture(now);
      const retrievedAt = expired ? new Date(started.getTime() - 25 * 3_600_000).toISOString() : stamp;
      return send({ ...fixture, retrievedAt: { submissions: retrievedAt, companyFacts: retrievedAt } });
    }
    case '/api/v1/market/risk-free-rate':
      return send({ source: 'US_TREASURY', tenor: '10Y', ratePercent: '4.25', observationDate: stamp.slice(0, 10),
        retrievedAt: stamp, sourceUrl: 'https://home.treasury.gov/', stale: false });
  }
  return send({ code: 'COMPANY_NOT_FOUND', message: 'Use the fictional EXMP ticker.', requestId: 'fixture' }, 404);
}).listen(18093, host, () => console.log(`Fictional WorthMeter fixture running on http://${host}:18093`));
