import type { CompanyIdentity } from '../api/companies.ts';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { TopicId } from '../learn/content.ts';

export type RootRoutes = { Home: undefined; Results: { initialQuery: string }; Company: CompanyIdentity; LearnTopic: { topic: TopicId }; About: undefined };
export type CompanyRoutes = {
  Overview: undefined; History: undefined; Calculator: undefined; ValuationResults: undefined;
  CompanySources: { periodEnd?: string; valuation?: boolean } | undefined;
  LearnTopic: { topic: TopicId };
};
export type HomeRoutes = { Research: undefined; Learn: undefined; Settings: undefined };
export type HomeScreenProps<T extends keyof HomeRoutes> = CompositeScreenProps<BottomTabScreenProps<HomeRoutes, T>, NativeStackScreenProps<RootRoutes>>;
export type ResearchProps = HomeScreenProps<'Research'>;
