import { isCompanyIdentity, type CompanyIdentity } from '../api/companies.ts';

export function recordRecent(history: CompanyIdentity[], company: CompanyIdentity): CompanyIdentity[] {
  const { ticker, cik, name } = company;
  return [{ ticker, cik, name }, ...history.filter(item => item.ticker !== ticker || item.cik !== cik)].slice(0, 5);
}

export function readRecent(value: unknown): CompanyIdentity[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isCompanyIdentity).reverse().reduce<CompanyIdentity[]>(recordRecent, []);
}
