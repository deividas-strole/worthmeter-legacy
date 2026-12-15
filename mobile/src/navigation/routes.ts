import type { CompanyIdentity } from '../api/companies.ts';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

export type RootRoutes = { Home: undefined; Results: { initialQuery: string }; Company: CompanyIdentity };
export type CompanyRoutes = { Overview: undefined; History: undefined; Calculator: undefined; ValuationResults: undefined };
export type HomeRoutes = { Research: undefined; Learn: undefined; Settings: undefined };
export type ResearchProps = CompositeScreenProps<BottomTabScreenProps<HomeRoutes, 'Research'>, NativeStackScreenProps<RootRoutes>>;
