import { ScrollView } from 'react-native';
import config from '../../app.json';
import { valuationMethodVersion } from '../valuation/inputs.ts';
import { Card, Copy, screenContent } from '../ui/ResearchUI.tsx';
import { Disclaimer } from '../ui/EducationUI.tsx';

export function AboutScreen() {
  return <ScrollView contentContainerStyle={screenContent}>
    <Card>
      <Copy heading>WorthMeter</Copy>
      <Copy>Stock Fair Value</Copy>
      <Copy>Explore company financials and estimate the fair value of a stock.</Copy>
      <Copy muted>Deividas Strole | Lake Apps</Copy>
      <Copy muted>App version {config.expo.version} · Model {valuationMethodVersion}</Copy>
    </Card>
    <Disclaimer />
  </ScrollView>;
}
