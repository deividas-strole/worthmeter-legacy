import { useState } from 'react';
import { useTheme } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Pressable, ScrollView } from 'react-native';
import type { CompanyRoutes } from '../navigation/routes.ts';
import { ContributionBar, FinancialPlot, WorthMeterGauge } from '../ui/FinancialCharts.tsx';
import { Action, Card, Copy, screenContent } from '../ui/ResearchUI.tsx';
import { CompanyHeading, FinancialStatus, Options, UnavailableValuation, ValuationInputsCard } from '../ui/ValuationUI.tsx';
import { useCompanySession } from '../valuation/CompanySession.tsx';
import { forecastShare, formatAmount, formatEstimate, percentage, scenarioLabels, scenarioNames,
  type ScenarioName } from '../valuation/presentation.ts';
import { assumptionErrors } from './ValuationCalculatorScreen.tsx';
import { Disclaimer } from '../ui/EducationUI.tsx';

const views = [{ value: 'forecast', label: 'Forecast chart' }, { value: 'table', label: 'Data table' },
  { value: 'present', label: 'Present value chart' }] as const;

export function ValuationResultsScreen({ navigation }: NativeStackScreenProps<CompanyRoutes, 'ValuationResults'>) {
  const { colors, dark } = useTheme();
  const { estimates, scenarios, inputs } = useCompanySession();
  const [selected, setSelected] = useState<ScenarioName>('base');
  const [view, setView] = useState<'forecast' | 'table' | 'present'>('forecast');
  const [details, setDetails] = useState(false);
  const current = estimates?.[selected];
  const fraction = current?.status === 'calculated' ? forecastShare(current.forecastPresentValue, current.equityValue) : undefined;
  return <ScrollView contentContainerStyle={screenContent}>
    <CompanyHeading />
    <FinancialStatus canRefresh />
    {estimates ? <>
      <WorthMeterGauge results={estimates} />
      <Copy heading>Compare scenarios</Copy>
      {scenarioNames.map(name => {
        const result = estimates[name];
        const assumptions = scenarios[name];
        return <Pressable key={name} accessibilityRole="button" accessibilityState={{ selected: selected === name }}
          onPress={() => setSelected(name)} style={{ borderWidth: selected === name ? 2 : 1, borderRadius: 16,
            borderColor: selected === name ? colors.primary : colors.border, backgroundColor: colors.card, padding: 16, gap: 4 }}>
          <Copy heading>{scenarioLabels[name]}{selected === name ? ' · selected' : ''}</Copy>
          <Copy>{result.status === 'calculated' ? 'USD $' + result.displayValuePerShare + ' per share' : assumptionErrors[result.code]}</Copy>
          <Copy muted>Growth {assumptions.forecastGrowth}% · Cost of equity {assumptions.costOfEquity}% · Terminal {assumptions.terminalGrowth}%</Copy>
        </Pressable>;
      })}
    </> : <UnavailableValuation />}
    {current?.status === 'calculated' && fraction !== undefined && <>
      <Card>
        <Copy heading>{scenarioLabels[selected]} · Five-year projection</Copy>
        <Copy muted>Projected FCFE and discounted cash flows in USD</Copy>
        <Options options={views} selected={view} onSelect={setView} />
        {view === 'table' ? current.forecast.map(year => <Copy key={year.year}>
          Year {year.year} · FCFE {formatEstimate(year.fcfe)} · Present value {formatEstimate(year.presentValue)}
        </Copy>) : <FinancialPlot kind={view === 'forecast' ? 'line' : 'bar'}
          color={view === 'forecast' ? (dark ? '#C4B5FD' : '#7C3AED') : colors.primary}
          points={current.forecast.map(year => ({
            label: 'Y' + year.year, amount: view === 'forecast' ? year.fcfe : year.presentValue,
          }))} />}
      </Card>
      <Card>
        <Copy heading>Valuation breakdown</Copy>
        <ContributionBar fraction={fraction} />
        <Copy>Forecast present value {formatEstimate(current.forecastPresentValue)} · {percentage(fraction)}</Copy>
        <Copy>Terminal present value {formatEstimate(current.terminalPresentValue)} · {percentage(fraction, true)}</Copy>
        <Copy>Estimated common equity {formatEstimate(current.equityValue)}</Copy>
        {inputs && <Copy>Eligible common shares {formatAmount(inputs.sharesOutstanding.amount, false)}</Copy>}
        <Copy>Estimated value per share USD ${current.displayValuePerShare}</Copy>
        <Copy muted>Terminal value reflects the cash flows beyond year five and is sensitive to the discount and terminal growth assumptions.</Copy>
        <Action label={details ? 'Hide calculation details' : 'Show calculation details'} onPress={() => setDetails(value => !value)} />
        {details && <>
          <Copy>Year-five FCFE {formatEstimate(current.forecast[4].fcfe)}</Copy>
          <Copy>Terminal value at year five {formatEstimate(current.terminalValue)}</Copy>
          <Copy>Discounted terminal value {formatEstimate(current.terminalPresentValue)}</Copy>
        </>}
      </Card>
      <ValuationInputsCard />
    </>}
    <Action label="Adjust assumptions" onPress={() => navigation.navigate('Calculator')} />
    <Action label="View valuation input sources" onPress={() => navigation.navigate('CompanySources', { valuation: true })} />
    <Action label="Learn WorthMeter methodology" onPress={() => navigation.navigate('LearnTopic', { topic: 'methodology' })} />
    <Disclaimer detailed />
  </ScrollView>;
}
