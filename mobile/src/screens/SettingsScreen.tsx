import { Alert, ScrollView } from 'react-native';
import { usePreferences, type AppearanceMode } from '../preferences/Preferences.tsx';
import { Action, Card, Copy, screenContent } from '../ui/ResearchUI.tsx';

const appearances: { mode: AppearanceMode; label: string }[] = [
  { mode: 'system', label: 'Follow system' }, { mode: 'light', label: 'Light' }, { mode: 'dark', label: 'Dark' },
];

export function SettingsScreen() {
  const { appearance, setAppearance, recent, clearRecent, storageError } = usePreferences();
  return <ScrollView contentContainerStyle={screenContent}>
    <Card>
      <Copy heading>Appearance</Copy>
      {appearances.map(({ mode, label }) => (
        <Action key={mode} label={appearance === mode ? label + ' (selected)' : label} onPress={() => setAppearance(mode)} />
      ))}
    </Card>
    <Card>
      <Copy heading>Recent research</Copy>
      <Copy muted>{recent.length ? `${recent.length} of 5 companies saved on this device.` : 'No companies saved.'}</Copy>
      <Action label="Clear recent research" disabled={!recent.length} onPress={() => Alert.alert(
        'Clear recent research?', 'This removes the recent companies saved on this device.',
        [{ text: 'Cancel', style: 'cancel' }, { text: 'Clear', style: 'destructive', onPress: clearRecent }],
      )} />
    </Card>
    {storageError && <Copy>Device storage is unavailable. Changes may be lost when you close WorthMeter.</Copy>}
  </ScrollView>;
}
