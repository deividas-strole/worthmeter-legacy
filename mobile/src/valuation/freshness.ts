import type { Financials, TreasuryRate } from '../api/financials.ts';

const hour = 3_600_000;
const day = 24 * hour;
const allowedClockSkew = 60_000;
export type ClockAnchor = { serverTime: number; wallAtReceipt: number; monotonicAtReceipt: number };

export function clockAnchor(serverDate: string | null, wall = Date.now(), monotonic = performance.now()): ClockAnchor {
  const serverTime = serverDate === null ? NaN : Date.parse(serverDate);
  return { serverTime: Number.isFinite(serverTime) ? serverTime + 1000 : wall, wallAtReceipt: wall, monotonicAtReceipt: monotonic };
}

export function snapshotTime(anchor: ClockAnchor, wall = Date.now(), monotonic = performance.now()): number {
  return anchor.serverTime + Math.max(0, wall - anchor.wallAtReceipt, monotonic - anchor.monotonicAtReceipt);
}

function sourceExpiry(sources: string[], stale: boolean, ttl: number, receivedAt: number): number {
  const times = sources.map(value => Date.parse(value));
  if (stale || times.some(time => !Number.isFinite(time) || time > receivedAt + allowedClockSkew)) return 0;
  return Math.min(receivedAt, ...times) + ttl;
}

export function financialExpiry(data: Financials, receivedAt: number): number {
  return sourceExpiry([data.retrievedAt.submissions, data.retrievedAt.companyFacts], data.stale, day, receivedAt);
}

export function valuationExpiry(data: Financials, receivedAt: number): number {
  if (data.valuation.status !== 'ready' || Date.parse(data.asOf) > receivedAt + allowedClockSkew) return 0;
  // The observation is still eligible on UTC day 180, and expires at the start of day 181.
  return Math.min(financialExpiry(data, receivedAt), Date.parse(data.valuation.inputs.sharesOutstanding.asOf) + 181 * day);
}

export function treasuryExpiry(data: TreasuryRate, receivedAt: number): number {
  return sourceExpiry([data.retrievedAt], data.stale, 2 * hour, receivedAt);
}
