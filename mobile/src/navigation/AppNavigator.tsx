import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator, type NativeStackScreenProps } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { Pressable, Text, useColorScheme } from 'react-native';
import { usePreferences } from '../preferences/Preferences.tsx';
import { CompanyOverviewScreen } from '../screens/CompanyOverviewScreen.tsx';
import { ResearchScreen } from '../screens/ResearchScreen.tsx';
import { SearchResultsScreen } from '../screens/SearchResultsScreen.tsx';
import { SettingsScreen } from '../screens/SettingsScreen.tsx';
import { HistoricalFinancialsScreen } from '../screens/HistoricalFinancialsScreen.tsx';
import { ValuationCalculatorScreen } from '../screens/ValuationCalculatorScreen.tsx';
import { ValuationResultsScreen } from '../screens/ValuationResultsScreen.tsx';
import { LearnScreen } from '../screens/LearnScreen.tsx';
import { LearnTopicScreen } from '../screens/LearnTopicScreen.tsx';
import { CompanySourcesScreen } from '../screens/CompanySourcesScreen.tsx';
import { AboutScreen } from '../screens/AboutScreen.tsx';
import { CompanySession } from '../valuation/CompanySession.tsx';
import { darkTheme, lightTheme } from '../ui/ResearchUI.tsx';
import type { CompanyRoutes, HomeRoutes, RootRoutes } from './routes.ts';

const Tabs = createBottomTabNavigator<HomeRoutes>();
const Stack = createNativeStackNavigator<RootRoutes>();
const CompanyStack = createNativeStackNavigator<CompanyRoutes>();
const icons: Record<keyof HomeRoutes, string> = { Research: '⌕', Learn: '▤', Settings: '⚙' };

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

function CompanyFlow({ route, navigation }: NativeStackScreenProps<RootRoutes, 'Company'>) {
  const identity = route.params;
  return <CompanySession key={identity.ticker + ':' + identity.cik} identity={identity}>
    <CompanyStack.Navigator initialRouteName="Overview">
      <CompanyStack.Screen name="Overview" options={{ title: 'Company overview', headerBackVisible: false,
        headerLeft: ({ tintColor }) => <Pressable accessibilityRole="button" accessibilityLabel="Go back"
          onPress={() => navigation.goBack()} style={{ minWidth: 48, minHeight: 48, justifyContent: 'center' }}>
          <Text style={{ color: tintColor, fontSize: 26 }}>‹</Text>
        </Pressable>,
      }}>
        {props => <CompanyOverviewScreen {...props} identity={identity}
          selectIssuer={candidate => navigation.replace('Company', candidate)} />}
      </CompanyStack.Screen>
      <CompanyStack.Screen name="History" component={HistoricalFinancialsScreen} options={{ title: 'Historical financials' }} />
      <CompanyStack.Screen name="Calculator" component={ValuationCalculatorScreen} options={{ title: 'DCF calculator' }} />
      <CompanyStack.Screen name="ValuationResults" component={ValuationResultsScreen} options={{ title: 'Valuation results' }} />
      <CompanyStack.Screen name="CompanySources" component={CompanySourcesScreen} options={{ title: 'Company data sources' }} />
      <CompanyStack.Screen name="LearnTopic" component={LearnTopicScreen} options={{ title: 'Learn' }} />
    </CompanyStack.Navigator>
  </CompanySession>;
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
      <Stack.Screen name="Company" component={CompanyFlow} options={{ headerShown: false }} />
      <Stack.Screen name="LearnTopic" component={LearnTopicScreen} options={{ title: 'Learn' }} />
      <Stack.Screen name="About" component={AboutScreen} options={{ title: 'About WorthMeter' }} />
    </Stack.Navigator>
  </NavigationContainer>;
}
