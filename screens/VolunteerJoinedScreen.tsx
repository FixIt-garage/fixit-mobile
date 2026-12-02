import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { Text } from '../components/Text';
import type { MainStackParamList } from '../navigation/AppNavigator';
import { formatLongDateTime } from '../src/format';
import { useTheme } from '../src/theme';

type Props = NativeStackScreenProps<MainStackParamList, 'VolunteerJoined'>;

export function joinedSummary(eventDate: Date | null, address: string): string {
  const parts = [eventDate ? formatLongDateTime(eventDate) : null, address || null].filter(Boolean);
  return parts.length > 0 ? `${parts.join(' · ')}.` : '';
}

export type VolunteerJoinedViewProps = {
  eventDate: Date | null;
  address: string;
  onDone: () => void;
};

export function VolunteerJoinedView({ eventDate, address, onDone }: VolunteerJoinedViewProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const summary = joinedSummary(eventDate, address);

  return (
    <View
      style={[
        styles.screen,
        {
          backgroundColor: theme.colors.bg.screen,
          paddingTop: insets.top,
          paddingBottom: Math.max(insets.bottom, theme.layout.bottomInset),
          paddingHorizontal: theme.layout.screenPadding,
        },
      ]}
    >
      <View style={styles.content}>
        <View style={[styles.outer, { backgroundColor: theme.colors.bg.successSoft }]}>
          <View style={[styles.inner, { backgroundColor: theme.colors.role.org }]}>
            <Icon name="heart-handshake" size={40} color="text/onBrand" />
          </View>
        </View>
        <Text
          variant="h1"
          accessibilityRole="header"
          style={[styles.centerText, { marginTop: theme.spacing.xl }]}
        >
          Ви в команді!
        </Text>
        {summary ? (
          <Text
            variant="body"
            color="secondary"
            style={[styles.centerText, { marginTop: theme.spacing.md }]}
          >
            {summary}
          </Text>
        ) : null}
        <Text variant="body" color="secondary" style={styles.centerText}>
          Організація звʼяжеться з вами напередодні.
        </Text>
      </View>

      <Button label="Чудово" gradient="org" onPress={onDone} />
    </View>
  );
}

export default function VolunteerJoinedScreen({ navigation, route }: Props) {
  const { eventDate, address } = route.params;

  return (
    <VolunteerJoinedView
      eventDate={eventDate ? new Date(eventDate) : null}
      address={address}
      onDone={() => navigation.popTo('Tabs', { screen: 'home' })}
    />
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outer: {
    width: 140,
    height: 140,
    borderRadius: 70,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inner: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerText: {
    textAlign: 'center',
  },
});
