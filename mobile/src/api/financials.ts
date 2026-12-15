import { CompanyApiError, createApiGet, record, staleFlag, timestamp, type CompanyIdentity, type Reason } from './companies.ts';
import { isCalendarDate, isPlainDecimal, readValuationInputs, type ValuationInputResult } from '../valuation/inputs.ts';
import { readDerivedInputs, readProvenance, type DerivedMetric, type FactProvenance, type ReportedMetric } from './provenance.ts';

export const annualMetrics = {
  reportedFreeCashFlow: 'Historical free cash flow',
  operatingCashFlow: 'Operating cash flow',
  capitalExpenditures: 'Capital expenditures',
  estimatedFcfe: 'Estimated historical FCFE',
  debtProceeds: 'Debt proceeds',
  debtRepayments: 'Debt repayments',
} as const;
export type AnnualMetric = keyof typeof annualMetrics;
export type ReportedFact = { amount: string; provenance: FactProvenance | null };
type DerivedFact = { amount: string; inputs: readonly ReportedMetric[] };
export type AnnualRow = Record<ReportedMetric, ReportedFact | null> & Record<DerivedMetric, DerivedFact | null> & {
  fiscalYear: number | null; periodStart: string; periodEnd: string; warnings: Reason[];
};
const balanceFields = {
  cashAndEquivalents: 'Cash and equivalents', currentLongTermDebt: 'Current portion of long-term debt',
  noncurrentLongTermDebt: 'Noncurrent long-term debt', totalDebt: 'Total debt', sharesOutstanding: 'Common shares',
} as const;
export type Financials = {
  asOf: string; annualCashFlows: AnnualRow[]; warnings: Reason[];
  retrievedAt: { submissions: string; companyFacts: string }; stale: boolean;
  valuation: ValuationInputResult;
  balances: (ReportedFact & { key: keyof typeof balanceFields; label: string; asOf: string; unit: 'USD' | 'shares' })[];
};
export type TreasuryRate = {
  ratePercent: string; observationDate: string; retrievedAt: string; sourceUrl: string; stale: boolean;
};

function invalid(): never { throw new CompanyApiError('INVALID_RESPONSE'); }
function calendar(value: unknown): string { return isCalendarDate(value) ? value : invalid(); }
function reasons(value: unknown): Reason[] {
  if (!Array.isArray(value)) return invalid();
  return value.map(item => {
    const { code, message } = record(item);
    return typeof code === 'string' && typeof message === 'string' ? { code, message } : invalid();
  });
}
function amount(value: unknown, unit: 'USD' | 'shares'): string {
  const item = record(value);
  if (item.unit !== unit || !isPlainDecimal(item.amount) ||
      (unit === 'shares' && !/^[1-9][0-9]*$/.test(item.amount))) return invalid();
  return item.amount;
}
function fact(value: unknown): ReportedFact | null {
  if (value === null) return null;
  const item = record(value);
  return { amount: amount(item, 'USD'), provenance: readProvenance(item.provenance) };
}
function derived(value: unknown, metric: DerivedMetric): DerivedFact | null {
  if (value === null) return null;
  const item = record(value);
  return { amount: amount(item, 'USD'), inputs: readDerivedInputs(item.inputs, metric) };
}

export function parseFinancials(body: Record<string, unknown>, identity: Pick<CompanyIdentity, 'ticker' | 'cik'>): Financials {
  if (body.ticker !== identity.ticker || body.cik !== identity.cik ||
      (body.currency !== null && body.currency !== 'USD') || !Array.isArray(body.annualCashFlows) ||
      body.annualCashFlows.length > 10) return invalid();
  const asOf = calendar(body.asOf);
  let previousEnd = '';
  const annualCashFlows = body.annualCashFlows.map(value => {
    const row = record(value);
    const periodStart = calendar(row.periodStart);
    const periodEnd = calendar(row.periodEnd);
    const year = row.fiscalYear;
    if (periodStart > periodEnd || periodEnd <= previousEnd || periodEnd > asOf ||
        (year !== null && (typeof year !== 'number' || !Number.isInteger(year)))) return invalid();
    previousEnd = periodEnd;
    return {
      fiscalYear: year, periodStart, periodEnd, warnings: reasons(row.warnings),
      operatingCashFlow: fact(row.operatingCashFlow), capitalExpenditures: fact(row.capitalExpenditures),
      reportedFreeCashFlow: derived(row.reportedFreeCashFlow, 'reportedFreeCashFlow'),
      estimatedFcfe: derived(row.estimatedFcfe, 'estimatedFcfe'),
      debtProceeds: fact(row.debtProceeds), debtRepayments: fact(row.debtRepayments),
    };
  });
  const balances: Financials['balances'] = [];
  for (const key of Object.keys(balanceFields) as (keyof typeof balanceFields)[]) {
    if (body[key] === null) continue;
    const item = record(body[key]);
    const unit = key === 'sharesOutstanding' ? 'shares' : 'USD';
    const date = calendar(item.asOf);
    if (date > asOf) return invalid();
    balances.push({ key, label: balanceFields[key], amount: amount(item, unit), asOf: date, unit, provenance: readProvenance(item.provenance) });
  }
  const sources = record(body.retrievedAt);
  const valuation = readValuationInputs(body);
  if (valuation.status === 'ready') {
    const eligible = valuation.inputs;
    const shares = record(body.sharesOutstanding);
    if (shares.amount !== eligible.sharesOutstanding.amount || shares.asOf !== eligible.sharesOutstanding.asOf ||
        shares.basis !== eligible.sharesOutstanding.basis ||
        !eligible.baseFcfe.periodEnds.every(end => annualCashFlows.some(row => row.periodEnd === end && row.estimatedFcfe !== null))) {
      return invalid();
    }
  }
  return {
    asOf, annualCashFlows, balances, valuation, warnings: reasons(body.warnings), stale: staleFlag(body.stale),
    retrievedAt: { submissions: timestamp(sources.submissions), companyFacts: timestamp(sources.companyFacts) },
  };
}

export function parseTreasury(body: Record<string, unknown>): TreasuryRate {
  if (body.source !== 'US_TREASURY' || body.tenor !== '10Y' || !isPlainDecimal(body.ratePercent) ||
      typeof body.sourceUrl !== 'string' || !/^https:\/\/home\.treasury\.gov\//.test(body.sourceUrl)) return invalid();
  return {
    ratePercent: body.ratePercent, observationDate: calendar(body.observationDate), sourceUrl: body.sourceUrl,
    retrievedAt: timestamp(body.retrievedAt), stale: staleFlag(body.stale),
  };
}

export function createFinancialApi(origin: string | undefined, request: typeof fetch = fetch) {
  const get = createApiGet(origin, request);
  return {
    async getCompanyFinancials(identity: CompanyIdentity, signal: AbortSignal) {
      const { body, serverDate } = await get('/companies/' + encodeURIComponent(identity.ticker)
        + '/financials?cik=' + encodeURIComponent(identity.cik), signal);
      return { data: parseFinancials(body, identity), serverDate };
    },
    async getRiskFreeRate(signal: AbortSignal) {
      const { body, serverDate } = await get('/market/risk-free-rate', signal);
      return { data: parseTreasury(body), serverDate };
    },
  };
}

export const financialApi = createFinancialApi(process.env.EXPO_PUBLIC_API_BASE_URL);
