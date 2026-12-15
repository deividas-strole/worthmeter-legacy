// Fictional development fixture from docs/design/financial-fixture.md.
export const fixtureIdentity = { ticker: 'EXMP', cik: '0000000001', name: 'Example Corporation (fictional)' };
const annual = [
  [2016, 55, 15, 40, null, null, null],
  [2017, 40, 45, -5, null, null, null],
  [2019, 65, 65, 0, null, null, null],
  [2020, 68, 20, 48, 0, 2, 46],
  [2021, 76, 18, 58, null, null, null],
  [2022, 82, 20, 62, null, null, null],
  [2023, 97, 22, 75, 0, 0, 75],
  [2024, 100, 20, 80, 2, 0, 82],
  [2025, 110, 24, 86, 8, 4, 90],
] as const;

export function financialFixture(now: Date) {
  const stamp = now.toISOString();
  const asOf = stamp.slice(0, 10);
  const shares = { amount: '10000000', unit: 'shares', asOf, basis: 'COMMON_POINT_IN_TIME' };
  const fact = (millions: number | null) => millions === null ? null
    : { amount: String(BigInt(millions) * 1_000_000n), unit: 'USD' };
  return {
    ...fixtureIdentity, asOf, currency: 'USD',
    annualCashFlows: annual.map(([fiscalYear, cfo, capex, fcf, proceeds, repayments, fcfe]) => ({
      fiscalYear, periodStart: fiscalYear + '-01-01', periodEnd: fiscalYear + '-12-31', warnings: [],
      operatingCashFlow: fact(cfo), capitalExpenditures: fact(capex),
      reportedFreeCashFlow: { ...fact(fcf), inputs: ['operatingCashFlow', 'capitalExpenditures'] },
      debtProceeds: fact(proceeds), debtRepayments: fact(repayments),
      estimatedFcfe: fcfe === null ? null : { ...fact(fcfe), inputs: ['operatingCashFlow', 'capitalExpenditures', 'debtProceeds', 'debtRepayments'] },
    })),
    cashAndEquivalents: null, currentLongTermDebt: null, noncurrentLongTermDebt: null, totalDebt: null, sharesOutstanding: shares,
    valuationEligibility: { supported: true, reasons: [] },
    valuationInputs: {
      methodVersion: 'FCFE_DCF_V1', valuationDate: asOf,
      baseFcfe: { amount: '82000000', unit: 'USD', periodEnds: ['2023-12-31', '2024-12-31', '2025-12-31'] },
      sharesOutstanding: shares,
    },
    retrievedAt: { submissions: stamp, companyFacts: stamp }, stale: false, warnings: [],
  };
}
