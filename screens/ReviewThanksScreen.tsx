import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { MainStackParamList } from '../navigation/AppNavigator';
import { useTheme } from '../src/theme';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { Text } from '../components/Text';

type Props = NativeStackScreenProps<MainStackParamList, 'ReviewThanks'>;

export type ReviewThanksViewProps = {
  onRequests: () => void;
};

export function ReviewThanksView({ onRequests }: ReviewThanksViewProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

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
            <Icon name="check" size={40} color="text/onBrand" />
          </View>
        </View>
        <Text
          variant="h1"
          accessibilityRole="header"
          style={[styles.centerText, { marginTop: theme.spacing.xl }]}
        >
          Дякуємо за відгук!
        </Text>
        <Text
          variant="body"
          color="secondary"
          style={[styles.centerText, { marginTop: theme.spacing.md }]}
        >
          Ваша оцінка допоможе іншим людям обрати надійного майстра.
        </Text>
      </View>

      <Button label="До заявок" onPress={onRequests} />
    </View>
  );
}

export default function ReviewThanksScreen({ navigation }: Props) {
  return (
    <ReviewThanksView onRequests={() => navigation.popTo('Tabs', { screen: 'requests' })} />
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
