import { isCalendarDate } from '../valuation/inputs.ts';
import type { AnnualRow } from './financials.ts';

const sourceHosts = ['sec.gov', 'www.sec.gov', 'data.sec.gov', 'home.treasury.gov'];
export function officialSourceLink(value: unknown): string | null {
  if (typeof value !== 'string' || /[\s\\\u0000-\u001f\u007f]/.test(value)) return null;
  const host = /^https:\/\/([a-z0-9.-]+)(?:[/?#]|$)/i.exec(value)?.[1].toLowerCase();
  return host && sourceHosts.includes(host) ? value : null;
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() && !/[\u0000-\u001f\u007f]/.test(value) ? value : null;
}

export type FactProvenance = NonNullable<ReturnType<typeof readProvenance>>;
export function readProvenance(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const source = value as Record<string, unknown>;
  const retrievedAt = text(source.retrievedAt);
  const metadata = {
    taxonomy: text(source.taxonomy), concept: text(source.concept), accessionNumber: text(source.accessionNumber),
    form: text(source.form), periodStart: isCalendarDate(source.periodStart) ? source.periodStart : null,
    periodEnd: isCalendarDate(source.periodEnd) ? source.periodEnd : null,
    filedAt: isCalendarDate(source.filedAt) ? source.filedAt : null,
    filingUrl: officialSourceLink(source.filingUrl), sourceUrl: officialSourceLink(source.sourceUrl),
    retrievedAt: retrievedAt && /T.*Z$/.test(retrievedAt) && Number.isFinite(Date.parse(retrievedAt)) ? retrievedAt : null,
    reviewSourceUrl: text(source.reviewSourceUrl),
  };
  return Object.values(metadata).some(item => item !== null) ? metadata : null;
}

const derivedInputs = {
  reportedFreeCashFlow: ['operatingCashFlow', 'capitalExpenditures'],
  estimatedFcfe: ['operatingCashFlow', 'capitalExpenditures', 'debtProceeds', 'debtRepayments'],
} as const;
export type DerivedMetric = keyof typeof derivedInputs;
export type ReportedMetric = typeof derivedInputs[DerivedMetric][number];

export function readDerivedInputs(value: unknown, metric: DerivedMetric): readonly ReportedMetric[] {
  const expected = derivedInputs[metric];
  if (!Array.isArray(value) || expected.length !== value.length || !expected.every(input => value.includes(input))) return [];
  return expected;
}

export function resolveDerivedSources(row: AnnualRow, metric: DerivedMetric) {
  const declared = row[metric]?.inputs ?? [];
  const parts = derivedInputs[metric].map(key => ({ key, fact: declared.includes(key) ? row[key] : null }));
  return { parts, complete: parts.every(part => part.fact !== null && part.fact.provenance !== null) };
}
