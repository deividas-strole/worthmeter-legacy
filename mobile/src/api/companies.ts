export type CompanyIdentity = { ticker: string; cik: string; name: string };
export type Reason = { code: string; message: string };
export type SearchResults = { results: CompanyIdentity[]; retrievedAt: string; stale: boolean };
export type CompanyProfile = CompanyIdentity & {
  industry: string | null;
  currency: string | null;
  sic: string | null;
  coverage: { status: 'SUPPORTED' | 'UNSUPPORTED' | 'UNVERIFIED'; reasons: Reason[] };
  retrievedAt: { tickerDirectory: string; submissions: string };
  stale: boolean;
};

export class CompanyApiError extends Error {
  readonly code: string;
  readonly candidates: CompanyIdentity[];
  readonly retryAt?: number;

  constructor(code: string, candidates: CompanyIdentity[] = [], retryAt?: number) {
    super(code);
    this.code = code;
    this.candidates = candidates;
    this.retryAt = retryAt;
  }
}

export function record(value: unknown): Record<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) return value as Record<string, unknown>;
  throw new CompanyApiError('INVALID_RESPONSE');
}

export function isCompanyIdentity(value: unknown): value is CompanyIdentity {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<CompanyIdentity>;
  return typeof v.ticker === 'string' && /^[A-Z0-9][A-Z0-9.-]{0,31}$/.test(v.ticker)
    && typeof v.cik === 'string' && /^\d{10}$/.test(v.cik) && v.cik !== '0000000000'
    && typeof v.name === 'string' && v.name.trim().length > 0;
}

function identities(value: unknown): CompanyIdentity[] {
  if (Array.isArray(value) && value.every(isCompanyIdentity)) return value;
  throw new CompanyApiError('INVALID_RESPONSE');
}

export function timestamp(value: unknown): string {
  if (typeof value === 'string' && /^\d{4}-\d\d-\d\dT/.test(value) && Number.isFinite(Date.parse(value))) return value;
  throw new CompanyApiError('INVALID_RESPONSE');
}

function nullableText(value: unknown): string | null {
  if (value === null || typeof value === 'string') return value;
  throw new CompanyApiError('INVALID_RESPONSE');
}

export function staleFlag(value: unknown): boolean {
  if (typeof value === 'boolean') return value;
  throw new CompanyApiError('INVALID_RESPONSE');
}

export function retryDeadline(value: string | null, now = Date.now()): number | undefined {
  if (!value) return;
  const deadline = /^\d+$/.test(value) ? now + Number(value) * 1000 : Date.parse(value);
  if (Number.isFinite(deadline) && deadline > now) return deadline;
}

export function createApiGet(origin: string | undefined, request: typeof fetch = fetch) {
  return async (path: string, signal: AbortSignal) => {
    const base = origin?.trim().replace(/\/$/, '');
    if (!base || !/^https?:\/\/[^/?#\s@]+$/.test(base)) throw new CompanyApiError('CONFIGURATION');
    const controller = new AbortController();
    const cancel = () => controller.abort();
    if (signal.aborted) cancel();
    signal.addEventListener('abort', cancel, { once: true });
    const timeout = setTimeout(cancel, 40_000);
    try {
      const response = await request(base + '/api/v1' + path, { signal: controller.signal });
      const serverDate = response.headers.get('Date');
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const body = payload && typeof payload === 'object' ? payload as Record<string, unknown> : {};
        if (response.status === 409 && body.code === 'AMBIGUOUS_TICKER') {
          const candidates = identities(record(body.details).candidates);
          if (candidates.length < 2) throw new CompanyApiError('INVALID_RESPONSE');
          throw new CompanyApiError('AMBIGUOUS_TICKER', candidates);
        }
        const codes: Record<number, string> = {
          400: 'INVALID_REQUEST', 404: 'COMPANY_NOT_FOUND', 429: 'RATE_LIMITED',
          502: 'UPSTREAM_INVALID_RESPONSE', 503: 'UPSTREAM_UNAVAILABLE',
        };
        throw new CompanyApiError(codes[response.status] ?? 'SERVER_ERROR', [],
          response.status === 429 || response.status === 503 ? retryDeadline(response.headers.get('Retry-After')) : undefined);
      }
      return { body: record(payload), serverDate };
    } catch (error) {
      if (error instanceof CompanyApiError) throw error;
      throw new CompanyApiError(controller.signal.aborted && !signal.aborted ? 'TIMEOUT' : 'NETWORK');
    } finally {
      clearTimeout(timeout);
      signal.removeEventListener('abort', cancel);
    }
  };
}

export function createCompanyApi(origin: string | undefined, request: typeof fetch = fetch) {
  const get = createApiGet(origin, request);
  return {
    async searchCompanies(query: string, signal: AbortSignal): Promise<SearchResults> {
      const q = query.trim();
      if (!q || q.length > 100) throw new CompanyApiError('INVALID_REQUEST');
      const { body } = await get('/companies/search?q=' + encodeURIComponent(q), signal);
      return { results: identities(body.results), retrievedAt: timestamp(body.retrievedAt), stale: staleFlag(body.stale) };
    },
    async getCompanyProfile(identity: CompanyIdentity, signal: AbortSignal): Promise<CompanyProfile> {
      const { body } = await get('/companies/' + encodeURIComponent(identity.ticker) + '/profile?cik=' + encodeURIComponent(identity.cik), signal);
      const selected = { ticker: body.ticker, cik: body.cik, name: body.name };
      if (!isCompanyIdentity(selected) || selected.ticker !== identity.ticker || selected.cik !== identity.cik) {
        throw new CompanyApiError('INVALID_RESPONSE');
      }
      const coverage = record(body.coverage);
      const status = coverage.status;
      if (status !== 'SUPPORTED' && status !== 'UNSUPPORTED' && status !== 'UNVERIFIED') {
        throw new CompanyApiError('INVALID_RESPONSE');
      }
      if (!Array.isArray(coverage.reasons)) throw new CompanyApiError('INVALID_RESPONSE');
      const reasons = coverage.reasons.map(value => {
        const reason = record(value);
        if (typeof reason.code !== 'string' || typeof reason.message !== 'string') throw new CompanyApiError('INVALID_RESPONSE');
        return { code: reason.code, message: reason.message };
      });
      const dates = record(body.retrievedAt);
      return {
        ...selected,
        sic: nullableText(body.sic), industry: nullableText(body.industry), currency: nullableText(body.currency),
        coverage: { status, reasons }, stale: staleFlag(body.stale),
        retrievedAt: { tickerDirectory: timestamp(dates.tickerDirectory), submissions: timestamp(dates.submissions) },
      };
    },
  };
}

export const companyApi = createCompanyApi(process.env.EXPO_PUBLIC_API_BASE_URL);
