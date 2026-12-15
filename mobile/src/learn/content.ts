import { valuationMethodVersion } from '../valuation/inputs.ts';

export const shortDisclaimer = 'Educational estimates only. Not investment advice.';
export const valuationDisclaimer = 'Estimated fair values depend on the financial data and assumptions you select. They do not represent current market prices, guaranteed future prices, or investment recommendations.';

export const officialSources = [
  { label: 'SEC EDGAR company filings', url: 'https://www.sec.gov/edgar/search/' },
  { label: 'SEC EDGAR data APIs', url: 'https://www.sec.gov/search-filings/edgar-application-programming-interfaces' },
  { label: 'U.S. Treasury daily yield curve rates', url: 'https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve' },
] as const;

export const workedExample = {
  ticker: 'EXMP', baseFcfe: '82000000', shares: '10000000',
  scenarios: [
    { label: 'Bear', growth: '1%', equityRate: '12%', terminalGrowth: '2.5%', amount: '83.15' },
    { label: 'Base', growth: '3%', equityRate: '10%', terminalGrowth: '2.5%', amount: '114.47' },
    { label: 'Bull', growth: '5%', equityRate: '8%', terminalGrowth: '2.5%', amount: '170.45' },
  ],
} as const;

export const glossary = [
  { term: 'Capital expenditures (capex)', definition: 'Cash spent acquiring property, plant, and equipment.' },
  { term: 'Cost of equity', definition: 'The return assumed by an equity investor. WorthMeter uses it to discount future equity cash flows.' },
  { term: 'Discounted cash flow (DCF)', definition: 'A method of estimating value by converting expected future cash flows to present value.' },
  { term: 'Free cash flow (FCF)', definition: 'In WorthMeter’s historical view, reported operating cash flow less capital expenditures.' },
  { term: 'Free cash flow to equity (FCFE)', definition: 'Cash flow available to equity holders. WorthMeter estimates it as historical FCF plus verified net borrowing.' },
  { term: 'Net borrowing', definition: 'Verified debt proceeds less principal repayments over the same fiscal period.' },
  { term: 'Shares outstanding', definition: 'Common shares outstanding at a specific date on the eligible listing basis.' },
  { term: 'Terminal growth', definition: 'The assumed annual cash flow growth from year six onward.' },
  { term: 'Terminal value', definition: 'At the end of year five, the estimated value of the cash flows after year five.' },
];

export function searchGlossary(query: string) {
  const normalized = query.trim().toLowerCase();
  return glossary.filter(item => (item.term + ' ' + item.definition).toLowerCase().includes(normalized));
}

export const topics = {
  dcf: {
    title: 'Understanding DCF', subtitle: 'Time value, forecasts and assumptions',
    sections: [
      { title: 'Why discount cash flow?', body: 'Money expected in the future is worth less today at a positive discount rate. Discounting each projected cash flow lets you add the values on the same date.' },
      { title: 'Where estimates come from', body: 'WorthMeter forecasts five years of cash flow, adds a terminal value for the years that follow, and discounts both at your selected cost of equity. Scenarios show how different assumptions change the estimate.' },
    ],
  },
  methodology: {
    title: 'WorthMeter methodology', subtitle: 'FCFE, valuation inputs and CAPM',
    sections: [
      { title: 'Historical FCF and estimated FCFE', body: 'Historical FCF subtracts capital expenditures from operating cash flow. FCFE adds verified net borrowing for the same fiscal period. WorthMeter uses the median FCFE from the latest three consecutive eligible annual periods.' },
      { title: 'Eligibility and valuation date', body: 'The model needs comparable U.S. dollar reporting, verified financing, and verified point-in-time common shares no more than 180 days old. Unsupported listings or missing evidence can prevent valuation while historical data remains available.' },
      { title: 'Equity value and per-share estimates', body: 'Discount five end-of-year FCFE forecasts at the cost of equity. Discount the terminal value back from year five and add it to the forecast present values. Divide common equity value by eligible shares. The model rounds only the displayed per-share estimate to cents.', formula: 'Year t FCFE = base FCFE × (1 + growth) to the power t. Terminal value at year five = year-five FCFE × (1 + terminal growth) ÷ (cost of equity − terminal growth). Present value = future amount ÷ (1 + cost of equity) to the power of the number of years.' },
      { title: 'CAPM is an educational reference', body: 'CAPM is one approach to estimating a cost of equity. It combines a risk-free rate, beta, and an equity risk premium. In this fictional example, 4% + 1.2 × 5% = 10%. WorthMeter does not calculate beta or derive your discount rate. The U.S. Treasury 10-year yield is informational.' },
      { title: 'Model version', body: valuationMethodVersion },
    ],
  },
  glossary: { title: 'Financial glossary', subtitle: 'Search terms used in WorthMeter', sections: [] },
  example: {
    title: 'Worked valuation example', subtitle: 'Fictional company EXMP',
    sections: [
      { title: 'Start with verified inputs', body: 'Example Corporation (EXMP) is fictional. Its three eligible annual FCFE figures are $75 million, $82 million, and $90 million. Their median is $82 million. The example uses 10 million common shares.' },
      { title: 'Work through the base estimate', body: 'At 3% forecast growth, 10% cost of equity, and 2.5% terminal growth, the discounted five-year forecast is about $338.06 million. The discounted terminal value is about $806.68 million. Add them and divide by 10 million shares to get about $114.47 per share.' },
    ],
  },
  sources: {
    title: 'Official data sources', subtitle: 'SEC filings, Treasury and the local model',
    sections: [
      { title: 'SEC EDGAR', body: 'WorthMeter uses public company filings and structured SEC facts. A filing date is when the document was submitted. The fiscal period is the time the facts describe. The retrieval timestamp is when WorthMeter fetched the source.' },
      { title: 'U.S. Treasury', body: 'The 10-year yield is a reference reported with its observation date. It is not automatically used as your cost of equity.' },
      { title: 'WorthMeter model', body: 'WorthMeter uses source data and your assumptions to calculate scenario estimates locally. The SEC and U.S. Treasury do not endorse WorthMeter.' },
    ],
  },
  disclaimer: {
    title: 'Limitations and disclaimer', subtitle: 'Educational use and uncertainty',
    sections: [
      { title: 'Educational use', body: valuationDisclaimer },
      { title: 'Source and model limitations', body: 'Filings can be incomplete, updated, or restated. Some companies lack verified financing or share data. Small changes to growth and the cost of equity can materially change a DCF estimate.' },
      { title: 'Independent verification', body: 'Verify inputs against the original filings and reflect on your assumptions. WorthMeter does not provide personalized financial, legal, or tax advice or buy, sell, or hold recommendations.' },
    ],
  },
} satisfies Record<string, { title: string; subtitle: string; sections: readonly { title: string; body: string; formula?: string }[] }>;

export type TopicId = keyof typeof topics;
export const topicIds = Object.keys(topics) as TopicId[];
