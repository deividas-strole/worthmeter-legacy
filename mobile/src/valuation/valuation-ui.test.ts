/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { financialFixture, fixtureIdentity } from '../../tools/financial-fixture.ts';
import { createFinancialApi, parseFinancials, parseTreasury } from '../api/financials.ts';
import { calculateScenarios, createInitialScenarios } from './dcf.ts';
import { clockAnchor, financialExpiry, snapshotTime, treasuryExpiry, valuationExpiry } from './freshness.ts';
import { editScenario, forecastShare, formatAmount, gaugePosition, historyPoints, historyValue, historyWindow,
  percentage, plotScale } from './presentation.ts';

const stamp = new Date('2026-03-01T12:00:00Z');
const hour = 3_600_000;
const data = () => parseFinancials(financialFixture(stamp), fixtureIdentity);

test('loads exact issuer history and values without requiring a valuation', () => {
  const body = financialFixture(stamp);
  const result = parseFinancials({ ...body, valuationInputs: null,
    valuationEligibility: { supported: false, reasons: [{ code: 'UNVERIFIED_LISTING', message: 'Coverage unverified.' }] } }, fixtureIdentity);
  assert.equal(result.valuation.status, 'unavailable');
  assert.equal(result.annualCashFlows.length, 9);
  assert.throws(() => parseFinancials(body, { ...fixtureIdentity, cik: '0000000002' }), { code: 'INVALID_RESPONSE' });
  assert.throws(() => parseFinancials({ ...body, annualCashFlows: [...body.annualCashFlows].reverse() }, fixtureIdentity), { code: 'INVALID_RESPONSE' });
  assert.throws(() => parseFinancials({ ...body, sharesOutstanding: { ...body.sharesOutstanding, amount: '9999999' } }, fixtureIdentity),
    { code: 'INVALID_RESPONSE' });
});

test('retains missing periods, reported zero and negative amounts', () => {
  const rows = data().annualCashFlows;
  assert.equal(historyWindow(rows, 5).length, 5);
  const points = historyPoints(historyWindow(rows, 10), 'reportedFreeCashFlow');
  assert.deepEqual(points.slice(1, 4).map(point => point.amount), ['-5000000', null, '0']);
  assert.equal(historyValue(rows[2], 'netBorrowing'), null);
  assert.equal(historyValue(rows[3], 'netBorrowing'), '-2000000');
  assert.equal(formatAmount('9007199254740993.01'), '$9,007,199,254,740,993.01');
  assert.equal(formatAmount('0'), '$0.00');
  assert.equal(formatAmount(null), '—');
  const scale = plotScale(['-5', '10']);
  assert.equal(scale('-5'), 0);
  assert.equal(scale('10'), 1);
  assert.equal(scale('0'), 1 / 3);
});

test('calculates approved scenario values and shows full-precision gauge and contribution ratios', () => {
  const { valuation } = data();
  assert.equal(valuation.status, 'ready');
  const { bear, base, bull } = calculateScenarios(valuation.inputs, createInitialScenarios());
  assert.equal(bear.status, 'calculated');
  assert.equal(base.status, 'calculated');
  assert.equal(bull.status, 'calculated');
  assert.deepEqual([bear.displayValuePerShare, base.displayValuePerShare, bull.displayValuePerShare], ['83.15', '114.47', '170.45']);
  assert.ok(Math.abs(gaugePosition(bear.valuePerShare, base.valuePerShare, bull.valuePerShare)! - 0.35876) < 0.0001);
  assert.equal(gaugePosition('5', '5', '10'), 0);
  assert.equal(gaugePosition('5', '10', '10'), 1);
  assert.equal(gaugePosition('5', '5', '5'), null);
  assert.equal(gaugePosition('5', '11', '10'), null);
  const fraction = forecastShare(base.forecastPresentValue, base.equityValue);
  assert.equal(percentage(fraction), '29.5%');
  assert.equal(percentage(fraction, true), '70.5%');
});

test('links Standard edits, preserves independent Advanced edits, and regenerates defaults locally', () => {
  const initial = createInitialScenarios();
  const standard = editScenario(initial, 'standard', 'base', 'forecastGrowth', '4.1');
  assert.equal(standard.bear.forecastGrowth, '2.1');
  assert.equal(standard.bull.forecastGrowth, '6.1');
  const advanced = editScenario(standard, 'advanced', 'bear', 'costOfEquity', '');
  assert.equal(advanced.bear.costOfEquity, '');
  assert.equal(advanced.base, standard.base);
  const { valuation } = data();
  assert.equal(valuation.status, 'ready');
  const results = calculateScenarios(valuation.inputs, advanced);
  assert.equal(results.bear.status, 'invalid');
  assert.equal(results.bull.status, 'calculated');
  assert.equal(results.range.status, 'unavailable');
  assert.equal(createInitialScenarios().base.forecastGrowth, '3');
});

test('uses the older retrieval timestamp and rejects stale or future observations', () => {
  const financials = data();
  financials.retrievedAt.submissions = new Date(stamp.getTime() - 3 * hour).toISOString();
  assert.equal(financialExpiry(financials, stamp.getTime()), stamp.getTime() + 21 * hour);
  assert.equal(financialExpiry({ ...financials, stale: true }, stamp.getTime()), 0);
  financials.retrievedAt.submissions = new Date(stamp.getTime() + 2 * hour).toISOString();
  assert.equal(financialExpiry(financials, stamp.getTime()), 0);
  const anchor = clockAnchor(stamp.toUTCString(), 10_000, 200);
  assert.equal(snapshotTime(anchor, 9000, 1200), stamp.getTime() + 2000);
});

test('expires valuation at the start of UTC day 181 independently of the snapshot', () => {
  const body = financialFixture(stamp);
  const shares = { ...body.sharesOutstanding, asOf: '2025-09-02' };
  const financials = parseFinancials({ ...body, sharesOutstanding: shares,
    valuationInputs: { ...body.valuationInputs, sharesOutstanding: shares } }, fixtureIdentity);
  assert.equal(valuationExpiry(financials, stamp.getTime()), Date.parse('2026-03-02'));
  assert.equal(financialExpiry(financials, stamp.getTime()), stamp.getTime() + 24 * hour);
});

test('loads financials and Treasury through separate endpoints and expires Treasury independently', async () => {
  const treasury = { tenor: '10Y', source: 'US_TREASURY', ratePercent: '4.25',
    observationDate: '2026-02-27', retrievedAt: stamp.toISOString(), stale: false, sourceUrl: 'https://home.treasury.gov/' };
  const paths: string[] = [];
  const api = createFinancialApi('https://worthmeter.example', async url => {
    const path = new URL(String(url)).pathname;
    paths.push(path);
    return Response.json(path.startsWith('/api/v1/market') ? treasury : financialFixture(stamp),
      { headers: { Date: stamp.toUTCString() } });
  });
  const signal = new AbortController().signal;
  assert.equal((await api.getCompanyFinancials(fixtureIdentity, signal)).serverDate, stamp.toUTCString());
  assert.equal((await api.getRiskFreeRate(signal)).data.ratePercent, '4.25');
  assert.deepEqual(paths, ['/api/v1/companies/EXMP/financials', '/api/v1/market/risk-free-rate']);
  assert.equal(treasuryExpiry(parseTreasury(treasury), stamp.getTime()), stamp.getTime() + 2 * hour);
});
