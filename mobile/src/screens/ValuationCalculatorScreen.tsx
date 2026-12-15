import { useState } from 'react';
import { Alert, ScrollView, TextInput, View } from 'react-native';
import Slider from '@react-native-community/slider';
import { useTheme } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { CompanyRoutes } from '../navigation/routes.ts';
import { WorthMeterGauge } from '../ui/FinancialCharts.tsx';
import { Action, Card, Copy, screenContent } from '../ui/ResearchUI.tsx';
import { CompanyHeading, FinancialStatus, Options, UnavailableValuation, ValuationInputsCard } from '../ui/ValuationUI.tsx';
import { useCompanySession } from '../valuation/CompanySession.tsx';
import { scenarioLabels, scenarioNames } from '../valuation/presentation.ts';
import type { ScenarioAssumptions } from '../valuation/dcf.ts';
import { isPlainDecimal } from '../valuation/inputs.ts';
import { Disclaimer, OfficialLink } from '../ui/EducationUI.tsx';

const fields: { key: keyof ScenarioAssumptions; label: string; min: number; max: number }[] = [
  { key: 'forecastGrowth', label: 'Forecast growth', min: -10, max: 15 },
  { key: 'costOfEquity', label: 'Cost of equity', min: 6, max: 25 },
  { key: 'terminalGrowth', label: 'Terminal growth', min: 0, max: 3 },
];
const modeOptions = [{ value: 'standard', label: 'Standard' }, { value: 'advanced', label: 'Advanced' }] as const;
const scenarioOptions = scenarioNames.map(value => ({ value, label: scenarioLabels[value] }));
export const assumptionErrors = {
  INVALID_FORECAST_GROWTH: 'Forecast growth must be between −10% and 15%.',
  INVALID_COST_OF_EQUITY: 'Cost of equity must be between 6% and 25%.',
  INVALID_TERMINAL_GROWTH: 'Terminal growth must be between 0% and 3%.',
  INSUFFICIENT_DISCOUNT_SPREAD: 'Cost of equity must exceed terminal growth by at least 2 percentage points.',
};

export function ValuationCalculatorScreen({ navigation }: NativeStackScreenProps<CompanyRoutes, 'Calculator'>) {
  const theme = useTheme();
  const session = useCompanySession();
  const { mode, scenarios, selected, estimates, rate } = session;
  const [showInputs, setShowInputs] = useState(false);
  const current = mode === 'standard' ? scenarios.base : scenarios[selected];
  function switchMode(next: typeof mode) {
    if (next === mode) return;
    if (next === 'standard' && session.hasIndependentEdits) {
      Alert.alert('Use linked scenarios?', 'Bear and Bull will be regenerated from Base. Their independent edits will be lost.',
        [{ text: 'Cancel', style: 'cancel' }, { text: 'Use Standard', onPress: () => session.setMode(next) }]);
    } else session.setMode(next);
  }
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={screenContent}>
    <CompanyHeading />
    <FinancialStatus canRefresh />
    {estimates ? <WorthMeterGauge results={estimates} /> : <UnavailableValuation />}
    {session.inputs && <>
      <Options options={modeOptions} selected={mode} onSelect={switchMode} />
      {mode === 'advanced' && <Options options={scenarioOptions} selected={selected} onSelect={session.setSelected} />}
      {fields.map(({ key, label, min, max }) => {
        const value = current[key];
        const numeric = isPlainDecimal(value) && Number.isFinite(Number(value)) ? Number(value) : min;
        const valid = isPlainDecimal(value) && Number.isFinite(Number(value)) && numeric >= min && numeric <= max;
        const sliderValue = Math.min(max, Math.max(min, numeric));
        return <Card key={key}>
          <Copy heading>{label}</Copy>
          <Copy muted>{min}% to {max}%</Copy>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <TextInput accessibilityLabel={label + ' in percent'} value={value} onChangeText={text => session.edit(key, text)}
              inputMode={min < 0 ? 'text' : 'decimal'} autoCorrect={false} autoCapitalize="none"
              style={{ minHeight: 52, flex: 1, borderWidth: 1, borderColor: '#64748B', borderRadius: 8,
                paddingHorizontal: 12, color: theme.colors.text, fontSize: 18 }} />
            <Copy>%</Copy>
          </View>
          {!valid && <Copy>Enter a percentage from {min} to {max}.</Copy>}
          <Slider accessibilityLabel={label + ' slider'} accessibilityValue={{ text: `${sliderValue}%` }}
            minimumValue={min} maximumValue={max} step={0.1} value={sliderValue}
            minimumTrackTintColor={theme.colors.primary} maximumTrackTintColor="#64748B"
            onValueChange={next => session.edit(key, next.toFixed(1))} style={{ minHeight: 48 }} />
        </Card>;
      })}
      {estimates && scenarioNames.map(name => {
        const result = estimates[name];
        return result.status === 'invalid' ? <Copy key={name}>{scenarioLabels[name]} · {assumptionErrors[result.code]}</Copy> : null;
      })}
      <Action label="Reset all assumptions" onPress={session.reset} />
      <Action label="View detailed valuation" onPress={() => navigation.navigate('ValuationResults')} disabled={!estimates} />
      <Action label={showInputs ? 'Hide fixed inputs' : 'Show fixed inputs'} onPress={() => setShowInputs(value => !value)} />
      {showInputs && <ValuationInputsCard />}
    </>}
    <Card>
      <Copy heading>U.S. Treasury 10-year reference</Copy>
      {rate ? <>
        <Copy>{rate.ratePercent}% · observation {rate.observationDate}</Copy>
        <Copy muted>Retrieved {new Date(rate.retrievedAt).toLocaleString()}</Copy>
        <OfficialLink label="Open Treasury source" url={rate.sourceUrl} />
      </> : <Copy>{session.treasury.loading ? 'Loading Treasury rate' : 'Treasury rate unavailable or expired'}</Copy>}
      {session.treasury.error?.retryAt ? <Copy muted>Retry after {new Date(session.treasury.error.retryAt).toLocaleTimeString()}.</Copy> : null}
      <Action label="Refresh Treasury reference" onPress={session.treasury.refresh}
        disabled={session.treasury.loading || session.offline} />
      <Copy muted>Informational only. Your cost of equity controls the valuation.</Copy>
    </Card>
    <Action label="Learn WorthMeter methodology" onPress={() => navigation.navigate('LearnTopic', { topic: 'methodology' })} />
    <Disclaimer detailed />
  </ScrollView>;
}
