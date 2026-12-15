import { useEffect, useState, type ReactNode } from 'react';
import { DefaultTheme, DarkTheme, useTheme } from '@react-navigation/native';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { CompanyApiError, type CompanyIdentity } from '../api/companies.ts';

export const lightTheme = { ...DefaultTheme, colors: {
  ...DefaultTheme.colors, background: '#F1F5F9', card: '#FFFFFF', text: '#0F172A', primary: '#2563EB', border: '#E2E8F0',
} };
export const darkTheme = { ...DarkTheme, colors: {
  ...DarkTheme.colors, background: '#0F172A', card: '#1E293B', text: '#F8FAFC', primary: '#60A5FA', border: '#334155',
} };

export function Copy({ children, heading = false, muted = false }: { children: ReactNode; heading?: boolean; muted?: boolean }) {
  const theme = useTheme();
  return <Text accessibilityRole={heading ? 'header' : undefined} style={{
    color: muted ? (theme.dark ? '#94A3B8' : '#475569') : theme.colors.text,
    fontSize: heading ? 24 : 16, lineHeight: heading ? 32 : 24, fontWeight: heading ? '600' : '400',
  }}>{children}</Text>;
}

export function Card({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>{children}</View>;
}

export function Action({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  const theme = useTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.button, { backgroundColor: theme.colors.primary, opacity: disabled ? 0.5 : pressed ? 0.82 : 1 }]}>
    <Text style={{ color: theme.dark ? '#0F172A' : '#FFFFFF', fontSize: 16, fontWeight: '600' }}>{label}</Text>
  </Pressable>;
}

export function SearchField({ value, onChange, onSubmit }: { value: string; onChange: (value: string) => void; onSubmit: () => void }) {
  const theme = useTheme();
  return <View style={{ gap: 8 }}>
    <Copy>Company ticker or name</Copy>
    <View style={[styles.field, { backgroundColor: theme.colors.card }]}>
      <TextInput accessibilityLabel="Company ticker or name" value={value} onChangeText={onChange} onSubmitEditing={onSubmit}
        returnKeyType="search" autoCapitalize="none" autoCorrect={false} placeholder="e.g. AAPL or Apple"
        placeholderTextColor={theme.dark ? '#94A3B8' : '#475569'} style={{ minHeight: 52, flex: 1, paddingHorizontal: 12, color: theme.colors.text, fontSize: 16 }} />
      {!!value && <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => onChange('')} style={styles.clear}>
        <Text style={{ color: theme.colors.text }}>Clear</Text>
      </Pressable>}
    </View>
    {value.trim().length > 100 && <Copy>Enter 100 characters or fewer.</Copy>}
  </View>;
}

export function CompanyList({ companies, onSelect, showCik = false }: {
  companies: CompanyIdentity[]; onSelect: (identity: CompanyIdentity) => void; showCik?: boolean;
}) {
  const { colors } = useTheme();
  const counts = new Map<string, number>();
  companies.forEach(({ ticker }) => counts.set(ticker, (counts.get(ticker) ?? 0) + 1));
  return <View style={[styles.list, { backgroundColor: colors.card, borderColor: colors.border }]}>
    {companies.map((item, index) => {
      const identify = showCik || (counts.get(item.ticker) ?? 0) > 1;
      return <Pressable key={item.ticker + ':' + item.cik} accessibilityRole="button"
        accessibilityLabel={item.ticker + ', ' + item.name + (identify ? ', CIK ' + item.cik : '')}
        onPress={() => onSelect(item)}
        style={({ pressed }) => [styles.row, {
          borderTopWidth: index === 0 ? 0 : StyleSheet.hairlineWidth, borderColor: colors.border, opacity: pressed ? 0.7 : 1,
        }]}>
        <Text accessible={false} style={[styles.companyIcon, { color: colors.primary, backgroundColor: colors.background }]}>▥</Text>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600' }}>{item.ticker}</Text>
          <Copy muted>{item.name}</Copy>
          {identify && <Copy muted>CIK {item.cik}</Copy>}
        </View>
        <Text accessible={false} style={{ color: colors.text, fontSize: 22 }}>›</Text>
      </Pressable>;
    })}
  </View>;
}

export function Loading({ label }: { label: string }) {
  return <View accessibilityLiveRegion="polite" style={styles.row}>
    <ActivityIndicator accessible={false} color={useTheme().colors.primary} />
    <Copy>{label}</Copy>
  </View>;
}

const errorMessages: Record<string, string> = {
  CONFIGURATION: 'The WorthMeter service URL is missing or invalid.',
  NETWORK: 'Could not reach WorthMeter. Check your connection and try again.',
  TIMEOUT: 'The request timed out. Try again.',
  INVALID_REQUEST: 'Check your search or company selection.',
  COMPANY_NOT_FOUND: 'This company could not be found. Check the ticker or choose another result.',
  RATE_LIMITED: 'Too many requests. Try again when the service is ready.',
  UPSTREAM_UNAVAILABLE: 'Company data is temporarily unavailable.',
  UPSTREAM_INVALID_RESPONSE: 'The financial data service returned an unusable response.',
  INVALID_RESPONSE: 'WorthMeter received an unexpected response.',
  SERVER_ERROR: 'WorthMeter could not complete the request.',
};

export function RequestError({ error, retry }: { error: CompanyApiError; retry: () => void }) {
  const [now, setNow] = useState(Date.now);
  const waiting = error.retryAt !== undefined && error.retryAt > now;
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [waiting]);
  return <Card>
    <View accessibilityLiveRegion="polite"><Copy>{errorMessages[error.code] ?? errorMessages.SERVER_ERROR}</Copy></View>
    {waiting && <Copy muted>Retry available after {new Date(error.retryAt!).toLocaleTimeString()}.</Copy>}
    {error.code !== 'CONFIGURATION' && <Action label="Retry" onPress={retry} disabled={waiting} />}
  </Card>;
}

export const screenContent = { padding: 16, gap: 16, paddingBottom: 32 } as const;
const styles = StyleSheet.create({
  list: { borderWidth: 1, borderRadius: 12 },
  companyIcon: { width: 40, paddingVertical: 8, textAlign: 'center', borderRadius: 8, fontSize: 18 },
  card: { borderWidth: 1, borderRadius: 12, padding: 16, gap: 8 },
  button: { minHeight: 52, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  field: { borderColor: '#64748B', borderRadius: 8, borderWidth: 1, flexDirection: 'row', alignItems: 'center' },
  clear: { minHeight: 48, minWidth: 56, justifyContent: 'center', alignItems: 'center' },
  row: { minHeight: 64, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
});
