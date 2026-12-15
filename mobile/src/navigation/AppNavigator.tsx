import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { ScrollView, Text, useColorScheme } from 'react-native';
import { usePreferences } from '../preferences/Preferences.tsx';
import { CompanyOverviewScreen } from '../screens/CompanyOverviewScreen.tsx';
import { ResearchScreen } from '../screens/ResearchScreen.tsx';
import { SearchResultsScreen } from '../screens/SearchResultsScreen.tsx';
import { SettingsScreen } from '../screens/SettingsScreen.tsx';
import { Card, Copy, darkTheme, lightTheme, screenContent } from '../ui/ResearchUI.tsx';
import type { HomeRoutes, RootRoutes } from './routes.ts';

const Tabs = createBottomTabNavigator<HomeRoutes>();
const Stack = createNativeStackNavigator<RootRoutes>();
const icons: Record<keyof HomeRoutes, string> = { Research: '⌕', Learn: '▤', Settings: '⚙' };

function LearnScreen() {
  return <ScrollView contentContainerStyle={screenContent}>
    <Card>
      <Copy heading>About WorthMeter</Copy>
      <Copy>WorthMeter uses company filings and adjustable assumptions to help you explore estimated fair value.</Copy>
      <Copy muted>For education only. WorthMeter does not provide investment advice.</Copy>
    </Card>
  </ScrollView>;
}

function HomeTabs() {
  return <Tabs.Navigator initialRouteName="Research" screenOptions={({ route }) => ({
    tabBarStyle: { minHeight: 64 },
    tabBarIcon: ({ color }) => <Text accessible={false} style={{ color, fontSize: 22 }}>{icons[route.name]}</Text>,
    headerShown: route.name !== 'Research',
  })}>
    <Tabs.Screen name="Research" component={ResearchScreen} />
    <Tabs.Screen name="Learn" component={LearnScreen} />
    <Tabs.Screen name="Settings" component={SettingsScreen} />
  </Tabs.Navigator>;
}

export function AppNavigator() {
  const { appearance } = usePreferences();
  const system = useColorScheme();
  const dark = (appearance === 'system' ? system : appearance) === 'dark';
  return <NavigationContainer theme={dark ? darkTheme : lightTheme}>
    <StatusBar style={dark ? 'light' : 'dark'} />
    <Stack.Navigator initialRouteName="Home">
      <Stack.Screen name="Home" component={HomeTabs} options={{ headerShown: false }} />
      <Stack.Screen name="Results" component={SearchResultsScreen} options={{ title: 'Search results' }} />
      <Stack.Screen name="Company" component={CompanyOverviewScreen} options={{ title: 'Company overview' }} />
    </Stack.Navigator>
  </NavigationContainer>;
}
