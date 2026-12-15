/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { financialFixture, fixtureIdentity } from '../../tools/financial-fixture.ts';
import { parseFinancials } from '../api/financials.ts';
import { officialSourceLink, readProvenance, resolveDerivedSources } from '../api/provenance.ts';
import { calculateScenarios, createInitialScenarios } from '../valuation/dcf.ts';
import { officialSources, searchGlossary, topicIds, topics, workedExample } from './content.ts';

const now = new Date('2026-03-01T12:00:00Z');
const filing = 'https://www.sec.gov/Archives/edgar/data/1/000000000126000001/exmp.htm';

test('only offers HTTPS links on recognized government hosts', () => {
  assert.equal(officialSourceLink(filing), filing);
  for (const source of officialSources) assert.equal(officialSourceLink(source.url), source.url);
  for (const value of [null, 'http://www.sec.gov/', 'https://www.sec.gov.evil.example/', 'https://www.sec.gov@evil.example/',
    'https://www.sec.gov\\evil.example', 'https://www.sec.gov:8443/', 'javascript:alert(1)', ' https://www.sec.gov/', 'https://www.sec.gov/\n']) {
    assert.equal(officialSourceLink(value), null);
  }
});

test('reads nullable provenance without manufacturing metadata or enabling unsafe links', () => {
  assert.equal(readProvenance(null), null);
  assert.equal(readProvenance(['unexpected']), null);
  assert.equal(readProvenance({ filingUrl: 'https://other.example/', filedAt: '2025-02-29' }), null);
  const metadata = readProvenance({ filingUrl: 'https://other.example/', accessionNumber: '0000000001-26-000001',
    filedAt: '2026-02-01', taxonomy: 'us-gaap', sourceUrl: 'https://data.sec.gov/api/xbrl/companyfacts/CIK0000000001.json',
    reviewSourceUrl: 'https://example.org/review' });
  assert.equal(metadata?.filingUrl, null);
  assert.equal(metadata?.filedAt, '2026-02-01');
  assert.equal(metadata?.periodEnd, null);
  assert.equal(metadata?.reviewSourceUrl, 'https://example.org/review');
});

test('resolves derived facts only against their declared same-row inputs', () => {
  const fixture = financialFixture(now);
  const last = fixture.annualCashFlows.at(-1)!;
  const withSources = {
    ...last,
    operatingCashFlow: { ...last.operatingCashFlow, provenance: { filingUrl: filing, filedAt: '2026-02-01' } },
    capitalExpenditures: { ...last.capitalExpenditures, provenance: { filingUrl: filing, concept: 'PaymentsToAcquirePropertyPlantAndEquipment' } },
  };
  const data = parseFinancials({ ...fixture, annualCashFlows: [...fixture.annualCashFlows.slice(0, -1), withSources] }, fixtureIdentity);
  const row = data.annualCashFlows.at(-1)!;
  const inputs = resolveDerivedSources(row, 'reportedFreeCashFlow');
  assert.equal(inputs.complete, true);
  assert.deepEqual(inputs.parts.map(part => part.fact?.amount), ['110000000', '24000000']);
  assert.equal(inputs.parts[0].fact?.provenance?.filingUrl, filing);
  assert.equal(resolveDerivedSources({ ...row, capitalExpenditures: null }, 'reportedFreeCashFlow').complete, false);
  assert.equal(resolveDerivedSources({ ...row, reportedFreeCashFlow: { amount: '86000000', inputs: [] } },
    'reportedFreeCashFlow').complete, false);
  assert.equal(data.balances[0].key, 'sharesOutstanding');
  assert.equal(data.balances[0].provenance, null);
});

test('provides all six offline topics and case-insensitive glossary search', () => {
  assert.equal(topicIds.length, 6);
  assert.deepEqual(searchGlossary('  CaPeX ').map(entry => entry.term), ['Capital expenditures (capex)']);
  assert.equal(searchGlossary('xyz123').length, 0);
  assert.ok(topics.methodology.sections.some(section => section.body.includes('4% + 1.2 × 5% = 10%')));
});

test('the fictional Learn example matches the existing engine and approved inputs', () => {
  const { valuation } = parseFinancials(financialFixture(now), fixtureIdentity);
  assert.equal(valuation.status, 'ready');
  assert.equal(valuation.inputs.baseFcfe.amount, workedExample.baseFcfe);
  assert.equal(valuation.inputs.sharesOutstanding.amount, workedExample.shares);
  const result = calculateScenarios(valuation.inputs, createInitialScenarios());
  const values = [result.bear, result.base, result.bull].map(scenario => {
    assert.equal(scenario.status, 'calculated');
    return scenario.displayValuePerShare;
  });
  assert.deepEqual(values, workedExample.scenarios.map(scenario => scenario.amount));
});
