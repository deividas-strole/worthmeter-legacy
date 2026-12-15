import { AppNavigator } from './src/navigation/AppNavigator.tsx';
import { PreferencesProvider } from './src/preferences/Preferences.tsx';

export default function App() {
  return (
    <PreferencesProvider>
      <AppNavigator />
    </PreferencesProvider>
  );
}
