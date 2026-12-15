import { useState, type ReactNode } from 'react';
import { Alert, Linking, Pressable, Text, View } from 'react-native';
import { useTheme } from '@react-navigation/native';
import { officialSourceLink } from '../api/provenance.ts';
import { shortDisclaimer, valuationDisclaimer } from '../learn/content.ts';
import { Copy } from './ResearchUI.tsx';

export function OfficialLink({ label, url }: { label: string; url: string | null }) {
  const theme = useTheme();
  const approved = officialSourceLink(url);
  if (!approved) return <Copy muted>{label} unavailable.</Copy>;
  const color = theme.dark ? '#60A5FA' : '#1D4ED8';
  return <Pressable accessibilityRole="link" accessibilityLabel={label} accessibilityHint="Opens in your browser"
    onPress={() => Linking.openURL(approved).catch(() => Alert.alert('Unable to open link', 'Try again when a browser and connection are available.'))}
    style={{ minHeight: 48, minWidth: 48, justifyContent: 'center', paddingVertical: 8 }}>
    <Text style={{ color, fontSize: 16, lineHeight: 24, textDecorationLine: 'underline' }}>{label}</Text>
  </Pressable>;
}

export function Expandable({ title, children }: { title: string; children: ReactNode }) {
  const { colors } = useTheme();
  const [expanded, setExpanded] = useState(false);
  return <View>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setExpanded(open => !open)}
      style={{ minHeight: 48, paddingVertical: 8, justifyContent: 'center' }}>
      <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600' }}>{title} {expanded ? '−' : '+'}</Text>
    </Pressable>
    {expanded && children}
  </View>;
}

export function Disclaimer({ detailed = false }: { detailed?: boolean }) {
  return <Copy muted>{detailed ? valuationDisclaimer : shortDisclaimer}</Copy>;
}
