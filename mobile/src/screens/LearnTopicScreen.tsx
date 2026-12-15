import { useState } from 'react';
import { ScrollView, TextInput } from 'react-native';
import { useTheme } from '@react-navigation/native';
import { officialSources, searchGlossary, topics, workedExample, type TopicId } from '../learn/content.ts';
import { Disclaimer, Expandable, OfficialLink } from '../ui/EducationUI.tsx';
import { Card, Copy, screenContent } from '../ui/ResearchUI.tsx';

export function LearnTopicScreen({ route }: { route: { params: { topic: TopicId } } }) {
  const topic = route.params.topic;
  const article = topics[topic];
  const [query, setQuery] = useState('');
  const theme = useTheme();
  const terms = searchGlossary(query);
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={screenContent}>
    <Copy heading>{article.title}</Copy>
    {article.sections.map(section => <Card key={section.title}>
      <Copy heading>{section.title}</Copy>
      <Copy>{section.body}</Copy>
      {'formula' in section && typeof section.formula === 'string' && <Expandable title="Show calculation steps">
        <Copy>{section.formula}</Copy>
      </Expandable>}
    </Card>)}
    {topic === 'glossary' && <>
      <Copy>Search financial terms</Copy>
      <TextInput accessibilityLabel="Search financial terms" value={query} onChangeText={setQuery}
        autoCorrect={false} style={{ minHeight: 52, color: theme.colors.text, backgroundColor: theme.colors.card,
          borderColor: '#64748B', borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, fontSize: 16 }} />
      {!terms.length && <Copy>No matching terms.</Copy>}
      {terms.map(item => <Card key={item.term}><Expandable title={item.term}><Copy>{item.definition}</Copy></Expandable></Card>)}
    </>}
    {topic === 'example' && <Card>
      <Copy heading>{workedExample.ticker} · Fictional scenarios</Copy>
      {workedExample.scenarios.map(scenario => <Copy key={scenario.label}>
        {scenario.label} · USD ${scenario.amount} per share · growth {scenario.growth}, cost of equity {scenario.equityRate}, terminal growth {scenario.terminalGrowth}
      </Copy>)}
    </Card>}
    {topic === 'sources' && <Card>
      <Copy heading>Open official sources</Copy>
      {officialSources.map(source => <OfficialLink key={source.url} {...source} />)}
    </Card>}
    <Disclaimer />
  </ScrollView>;
}
