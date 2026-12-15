import { ScrollView } from 'react-native';
import type { HomeScreenProps } from '../navigation/routes.ts';
import { topicIds, topics } from '../learn/content.ts';
import { Action, Card, Copy, screenContent } from '../ui/ResearchUI.tsx';

export function LearnScreen({ navigation }: HomeScreenProps<'Learn'>) {
  return <ScrollView contentContainerStyle={screenContent}>
    <Copy heading>Understand valuation</Copy>
    <Copy>Learn the method behind the numbers.</Copy>
    {topicIds.map(topic => <Card key={topic}>
      <Action label={topics[topic].title} onPress={() => navigation.navigate('LearnTopic', { topic })} />
      <Copy muted>{topics[topic].subtitle}</Copy>
    </Card>)}
  </ScrollView>;
}
