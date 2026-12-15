import { useNetInfo } from '@react-native-community/netinfo';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { CompanyApiError, type CompanyIdentity } from '../api/companies.ts';
import { financialApi } from '../api/financials.ts';
import { calculateScenarios, createInitialScenarios, type ScenarioAssumptions } from './dcf.ts';
import { clockAnchor, financialExpiry, snapshotTime, treasuryExpiry, valuationExpiry } from './freshness.ts';
import { editScenario, type ScenarioName } from './presentation.ts';

function useSnapshot<T>(load: (signal: AbortSignal) => Promise<{ data: T; serverDate: string | null }>, offline: boolean) {
  const [snapshot, setSnapshot] = useState<{ data: T; clock: ReturnType<typeof clockAnchor> }>();
  const [error, setError] = useState<CompanyApiError>();
  const [loading, setLoading] = useState(!offline);
  const [attempt, setAttempt] = useState(0);
  const retryNotBefore = useRef(0);
  useEffect(() => {
    if (offline || Date.now() < retryNotBefore.current) { setLoading(false); return; }
    const controller = new AbortController();
    setLoading(true);
    setError(undefined);
    load(controller.signal).then(({ data, serverDate }) => {
      if (!controller.signal.aborted) setSnapshot({ data, clock: clockAnchor(serverDate) });
    }).catch((failure: unknown) => {
      if (!controller.signal.aborted) {
        const apiError = failure instanceof CompanyApiError ? failure : new CompanyApiError('NETWORK');
        retryNotBefore.current = apiError.retryAt ?? 0;
        setError(apiError);
      }
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [offline, attempt, load]);
  return {
    snapshot, error, loading,
    refresh() {
      if (!loading && !offline && (error?.retryAt ?? 0) <= Date.now()) setAttempt(value => value + 1);
    },
  };
}

function useCompanyState(identity: CompanyIdentity) {
  const network = useNetInfo();
  // LAN development can work without public Internet access.
  const offline = network.isConnected === false;
  const loadFinancials = useMemo(() => (signal: AbortSignal) => financialApi.getCompanyFinancials(identity, signal),
    [identity]);
  const financials = useSnapshot(loadFinancials, offline);
  const treasury = useSnapshot(financialApi.getRiskFreeRate, offline);
  const [mode, setMode] = useState<'standard' | 'advanced'>('standard');
  const [scenarios, setScenarios] = useState(createInitialScenarios);
  const [selected, setSelected] = useState<ScenarioName>('base');
  const [, checkTime] = useState(0);

  const stored = financials.snapshot;
  const data = stored?.data;
  const dataExpiry = stored ? financialExpiry(stored.data, stored.clock.serverTime) : 0;
  const estimateExpiry = stored ? valuationExpiry(stored.data, stored.clock.serverTime) : 0;
  const financialNow = stored ? snapshotTime(stored.clock) : Date.now();
  const reference = treasury.snapshot;
  const rateExpiry = reference ? treasuryExpiry(reference.data, reference.clock.serverTime) : 0;
  const rateNow = reference ? snapshotTime(reference.clock) : Date.now();
  const nextExpiry = Math.min(...[dataExpiry - financialNow, estimateExpiry - financialNow, rateExpiry - rateNow]
    .filter(remaining => remaining > 0));
  useEffect(() => {
    const tick = () => checkTime(value => value + 1);
    const timer = Number.isFinite(nextExpiry) ? setTimeout(tick, nextExpiry) : undefined;
    const listener = AppState.addEventListener('change', state => { if (state === 'active') tick(); });
    return () => { clearTimeout(timer); listener.remove(); };
  }, [nextExpiry]);

  const inputs = data?.valuation.status === 'ready' ? data.valuation.inputs : undefined;
  const estimateAvailable = inputs !== undefined && financialNow < estimateExpiry;
  const estimates = useMemo(() => inputs && estimateAvailable ? calculateScenarios(inputs, scenarios) : undefined,
    [inputs, scenarios, estimateAvailable]);
  const linked = createInitialScenarios(scenarios.base);
  const hasIndependentEdits = (['bear', 'bull'] as const).some(name =>
    (['forecastGrowth', 'costOfEquity', 'terminalGrowth'] as const).some(field => scenarios[name][field] !== linked[name][field]));
  return {
    identity, offline, financials, treasury, data, inputs, estimates,
    expired: data !== undefined && financialNow >= dataExpiry,
    sharesExpired: inputs !== undefined && financialNow < dataExpiry && !estimateAvailable,
    rate: reference && rateNow < rateExpiry ? reference.data : undefined,
    scenarios, mode, selected, setSelected, hasIndependentEdits,
    setMode(next: 'standard' | 'advanced') {
      setMode(next);
      if (next === 'standard') { setScenarios(current => createInitialScenarios(current.base)); setSelected('base'); }
    },
    edit(field: keyof ScenarioAssumptions, value: string) {
      setScenarios(current => editScenario(current, mode, selected, field, value));
    },
    reset() { setScenarios(createInitialScenarios()); setSelected('base'); },
  };
}

const Session = createContext<ReturnType<typeof useCompanyState> | null>(null);
export function CompanySession({ identity, children }: { identity: CompanyIdentity; children: ReactNode }) {
  const session = useCompanyState(identity);
  return <Session.Provider value={session}>{children}</Session.Provider>;
}
export function useCompanySession() {
  const session = useContext(Session);
  if (!session) throw new Error('CompanySession is required.');
  return session;
}
