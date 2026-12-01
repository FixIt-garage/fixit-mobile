import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { MainStackParamList } from '../navigation/AppNavigator';
import { ApiError } from '../api/client';
import {
  useServiceCenter,
  useServiceCenterReviews,
  type OpeningHours,
  type ServiceCenterReview,
  type ServiceCenter,
} from '../src/api/serviceCenters';
import { useTheme } from '../src/theme';
import { colors as themeColors } from '../src/theme/colors';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { NutRating } from '../components/NutRating';
import { Text } from '../components/Text';

type Props = NativeStackScreenProps<MainStackParamList, 'ServiceCenterProfile'>;

type ServiceCenterProfileViewProps = {
  center: ServiceCenter;
  onBack: () => void;
  onCall: () => void;
  onCreateRequest: () => void;
  reviews?: ServiceCenterReview[];
};

function formatTime(time: string) {
  return time.replace(/^0/, '');
}

function formatOpeningHours(openingHours: OpeningHours | null): string | null {
  if (!openingHours) return null;

  const days = [
    ['Пн', openingHours.monday],
    ['Вт', openingHours.tuesday],
    ['Ср', openingHours.wednesday],
    ['Чт', openingHours.thursday],
    ['Пт', openingHours.friday],
    ['Сб', openingHours.saturday],
    ['Нд', openingHours.sunday],
  ] as const;

  const groups: { start: string; end: string; hours: string }[] = [];
  let currentGroup: { start: string; end: string; hours: string } | null = null;

  for (const [day, interval] of days) {
    if (!interval) {
      if (currentGroup) {
        groups.push(currentGroup);
        currentGroup = null;
      }
      continue;
    }

    const hours = `${formatTime(interval.open)}–${formatTime(interval.close)}`;

    if (currentGroup && currentGroup.hours === hours) {
      currentGroup.end = day;
    } else {
      if (currentGroup) groups.push(currentGroup);
      currentGroup = { start: day, end: day, hours };
    }
  }

  if (currentGroup) groups.push(currentGroup);
  if (groups.length === 0) return null;

  return groups
    .map(
      ({ start, end, hours }) =>
        `${start === end ? start : `${start}–${end}`} ${hours}`,
    )
    .join(' · ');
}

function ProfileInfoRow({
  icon,
  text,
}: {
  icon: 'clock' | 'phone';
  text: string;
}) {
  return (
    <View style={styles.profileInfoRow}>
      <Icon
        name={icon}
        size={20}
        color="text/secondary"
        strokeWidth={1.75}
      />
      <Text variant="body" color="primary" style={styles.profileInfoText}>
        {text}
      </Text>
    </View>
  );
}

export function ServiceCenterProfileView({
  center,
  onBack,
  onCall,
  onCreateRequest,
  reviews = [],
}: ServiceCenterProfileViewProps) {
  const theme = useTheme();

  const openingHoursText = formatOpeningHours(center.openingHours);
  const addressText = [center.city, center.address].filter(Boolean).join(', ');
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addressText)}`;

  return (
    <View style={styles.screen}>
      <StatusBar hidden />

      <View style={styles.header}>
        <View style={styles.statusTime} pointerEvents="none">
          <Text style={styles.statusTimeText}>9:41</Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Назад"
          onPress={onBack}
          style={({ pressed }) => [
            styles.backButton,
            { borderColor: theme.colors.border.default },
            pressed && styles.backButtonPressed,
          ]}
        >
          <Icon
            name="chevron-left"
            size={20}
            color="text/primary"
            strokeWidth={1.75}
          />
        </Pressable>
      </View>

      <View
        style={[
          styles.content,
          { backgroundColor: theme.colors.bg.surface },
        ]}
      >
        <ScrollView
          style={styles.contentScroll}
          contentContainerStyle={styles.contentScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.identity}>
            <Text variant="labelMono" color="secondary">
              СЕРВІСНИЙ ЦЕНТР
            </Text>

            <Text
              variant="h1"
              accessibilityRole="header"
              numberOfLines={1}
              style={styles.title}
            >
              {center.name}
            </Text>
          </View>

          <View style={styles.ratingRow}>
            <View style={styles.ratingDetails}>
              {center.rating !== null ? (
                <NutRating
                  mode="display"
                  rating={center.rating}
                  size={44}
                  decimalSeparator="."
                />
              ) : (
                <View style={styles.ratingPlaceholder} />
              )}

              <Text variant="bodySmall" color="secondary">
                {`${center.reviewsCount} відгуків`}
              </Text>
            </View>

            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: center.isOpen
                    ? themeColors.bg.successSoft
                    : theme.colors.bg.subtle,
                },
              ]}
            >
              <Text
                variant="labelMonoBold"
                style={{
                  color: center.isOpen
                    ? themeColors.text.success
                    : theme.colors.text.secondary,
                  textTransform: 'uppercase',
                }}
              >
                {center.workingStatus}
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRows}>
            {addressText ? (
              <View style={styles.addressGroup}>
                <View style={styles.profileInfoRow}>
                  <Icon
                    name="map-pin"
                    size={20}
                    color="text/primary"
                    strokeWidth={1.75}
                  />
                  <Text variant="body" color="primary" style={styles.profileInfoText}>
                    {addressText}
                  </Text>
                </View>

                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel="Відкрити адресу в Google Maps"
                  onPress={() => void Linking.openURL(mapsUrl)}
                  style={({ pressed }) => [
                    styles.mapsLink,
                    pressed && styles.mapsLinkPressed,
                  ]}
                >
                  <Text variant="bodyBold" color="brand">
                    Відкрити в Google Maps
                  </Text>
                  <Icon
                    name="chevron-right"
                    size={16}
                    color="text/brand"
                    strokeWidth={2}
                  />
                </Pressable>
              </View>
            ) : null}

            {openingHoursText ? (
              <ProfileInfoRow icon="clock" text={openingHoursText} />
            ) : null}

            {center.phone ? (
              <ProfileInfoRow icon="phone" text={center.phone} />
            ) : null}
          </View>

          {reviews.length > 0 ? (
            <View style={styles.servicesSection}>
              <Text variant="labelMono" color="secondary">
                ВІДГУКИ
              </Text>

              {reviews.map((review) => (
                <View key={review.id} style={styles.reviewItem}>
                  <View style={styles.reviewHeader}>
                    <Text variant="body" color="primary">
                      {`${review.authorFirstName} ${review.authorLastName}`}
                    </Text>
                    <Text variant="bodySmall" color="secondary">
                      {`★ ${review.rating}/5`}
                    </Text>
                  </View>
                  {review.comment ? (
                    <Text variant="bodySmall" color="secondary">
                      {review.comment}
                    </Text>
                  ) : null}
                </View>
              ))}
            </View>
          ) : null}

          {center.services.length > 0 ? (
            <View style={styles.servicesSection}>
              <Text variant="labelMono" color="secondary">
                ПОСЛУГИ
              </Text>

              <View style={styles.servicesGrid}>
                {center.services.map((service) => (
                  <View key={service.id} style={styles.serviceChip}>
                    <Text style={styles.serviceChipText}>{service.name}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.callButtonContainer}>
          <Button
            label="Надіслати заявку"
            gradient="client"
            onPress={onCreateRequest}
            style={styles.callButton}
          />
          {center.phone ? (
            <Button
              label="Подзвонити"
              variant="secondary"
              onPress={onCall}
              style={styles.callButton}
            />
          ) : null}
        </View>
      </View>
    </View>
  );
}

export default function ServiceCenterProfileScreen({
  navigation,
  route,
}: Props) {
  const theme = useTheme();
  const { serviceCenterId, draftDescription } = route.params;
  const centerQuery = useServiceCenter(serviceCenterId);
  const reviewsQuery = useServiceCenterReviews(centerQuery.data?.id ?? 0);

  const goBack = () => navigation.goBack();

  if (centerQuery.isPending) {
    return (
      <View
        style={[styles.center, { backgroundColor: theme.colors.bg.screen }]}
      >
        <ActivityIndicator
          accessibilityLabel="Завантаження профілю"
          color={theme.colors.bg.brand}
        />
      </View>
    );
  }

  if (centerQuery.isError) {
    const notFound =
      centerQuery.error instanceof ApiError && centerQuery.error.status === 404;

    return (
      <View
        style={[
          styles.center,
          {
            backgroundColor: theme.colors.bg.screen,
            padding: theme.layout.screenPadding,
            gap: theme.spacing.md,
          },
        ]}
      >
        <Text variant="h2" style={styles.centerText}>
          {notFound
            ? 'Сервісний центр не знайдено'
            : 'Не вдалося завантажити профіль'}
        </Text>

        {!notFound ? (
          <Button
            label="Спробувати ще раз"
            onPress={() => void centerQuery.refetch()}
          />
        ) : null}

        <Button label="Назад" variant="secondary" onPress={goBack} />
      </View>
    );
  }

  return (
    <ServiceCenterProfileView
      center={centerQuery.data}
      reviews={reviewsQuery.data?.items}
      onBack={goBack}
      onCreateRequest={() =>
        navigation.navigate('CreateServiceCenterRequest', {
          serviceCenterId,
          description: draftDescription,
        })
      }
      onCall={() => {
        const phone = centerQuery.data.phone;
        if (phone) {
          void Linking.openURL(`tel:${phone.replace(/[^\d+]/g, '')}`);
        }
      }}
    />
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: themeColors.bg.screen,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerText: {
    textAlign: 'center',
  },
  header: {
    height: 96,
    backgroundColor: themeColors.bg.screen,
  },
  statusTime: {
    position: 'absolute',
    top: 4,
    left: 20,
  },
  statusTimeText: {
    fontFamily: 'JetBrainsMono_700Bold',
    fontSize: 12,
    lineHeight: 16,
    color: themeColors.text.primary,
  },
  backButton: {
    position: 'absolute',
    top: 36,
    left: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    backgroundColor: themeColors.bg.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonPressed: {
    opacity: 0.75,
  },
  content: {
    flex: 1,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    overflow: 'hidden',
    paddingTop: 12,
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  contentScroll: {
    flex: 1,
  },
  contentScrollContent: {
    paddingBottom: 12,
  },
  identity: {
    gap: 12,
  },
  title: {
    maxWidth: 185,
  },
  ratingRow: {
    marginTop: 16,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ratingDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  ratingPlaceholder: {
    width: 44,
    height: 44,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  divider: {
    height: 1,
    marginTop: 16,
    backgroundColor: themeColors.border.default,
  },
  infoRows: {
    marginTop: 16,
    gap: 14,
  },
  addressGroup: {
    gap: 8,
  },
  profileInfoRow: {
    minHeight: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  profileInfoText: {
    flex: 1,
  },
  mapsLink: {
    alignSelf: 'flex-start',
    marginLeft: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  mapsLinkPressed: {
    opacity: 0.7,
  },
  servicesSection: {
    marginTop: 20,
    gap: 10,
  },
  reviewItem: {
    paddingVertical: 10,
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: themeColors.border.default,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  servicesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  serviceChip: {
    alignSelf: 'flex-start',
    height: 32,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: themeColors.roleSoft.center,
    justifyContent: 'center',
  },
  serviceChipText: {
    color: themeColors.role.center,
    fontFamily: 'Onest_400Regular',
    fontSize: 14,
    lineHeight: 20,
  },
  callButtonContainer: {
    paddingTop: 12,
    gap: 12,
  },
  callButton: {
    width: '100%',
    height: 56,
    borderRadius: 28,
  },
});
