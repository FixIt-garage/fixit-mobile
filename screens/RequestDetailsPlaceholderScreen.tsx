import { useAuth } from '../src/auth/AuthProvider';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Icon } from '../components/Icon';
import { InfoRow } from '../components/InfoRow';
import { StatusChip, issueStatusToChipStatus } from '../components/StatusChip';
import { Text } from '../components/Text';
import type { MainStackParamList } from '../navigation/AppNavigator';
import { useCategories } from '../src/api/categories';
import {
  useIssueDetails,
  useUpdateIssueStatus,
  type BackendIssueStatus,
} from '../src/api/issues';
import { useMasterPublic } from '../src/api/masterPublic';
import { formatRating, formatShortDateTime } from '../src/format';
import { useTheme } from '../src/theme';

type Props = NativeStackScreenProps<MainStackParamList, 'RequestDetails'>;

const TIMELINE_STEPS: {
  status: BackendIssueStatus;
  label: string;
}[] = [
  { status: 'sent', label: 'Надіслана' },
  { status: 'accepted', label: 'Прийнята майстром' },
  { status: 'in_progress', label: 'В роботі' },
  { status: 'done', label: 'Виконана' },
];

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

function normalizeRating(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  const rating = typeof value === 'number' ? value : Number(value);

  return Number.isFinite(rating) ? rating : null;
}

function formatHeaderDate(value: string) {
  const date = new Date(value);

  return new Intl.DateTimeFormat('uk-UA', {
    day: 'numeric',
    month: 'long',
  })
    .format(date)
    .toLocaleUpperCase('uk-UA');
}

export default function RequestDetailsPlaceholderScreen({
  navigation,
  route,
}: Props) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const insets = useSafeAreaInsets();
  const { issueId, title: initialTitle } = route.params;

  const { state } = useAuth();

  const isMaster =
    state.status === 'signedIn' && state.user.role === 'master';

  const updateStatusMutation = useUpdateIssueStatus(issueId);
  const issueQuery = useIssueDetails(issueId);
  const categoriesQuery = useCategories();

  const issue = issueQuery.data;
  const assignedMaster = issue?.assigned_master ?? null;
  const assignedMasterId = issue?.assignee_master_id ?? 0;
  const masterQuery = useMasterPublic(assignedMasterId);

  const master = masterQuery.data;
  const category = categoriesQuery.data?.find(
    (item) => item.id === issue?.category_id,
  );

  if (issueQuery.isLoading) {
    return (
      <View
        style={[
          styles.screen,
          styles.center,
          { backgroundColor: theme.colors.bg.screen },
        ]}
      >
        <View style={[styles.header, { paddingTop: insets.top }]}>
          <View style={styles.headerRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Назад"
              onPress={() => navigation.goBack()}
              style={styles.backButton}
            >
              <Icon name="chevron-left" size={24} color="icon/default" />
            </Pressable>
            <Text variant="h3">Заявка №{issueId}</Text>
          </View>
        </View>
        <ActivityIndicator size="large" color={theme.colors.bg.brand} />
        <Text variant="body" color="secondary">
          Завантажуємо заявку...
        </Text>
      </View>
    );
  }

  if (issueQuery.isError || !issue) {
    return (
      <View
        style={[
          styles.screen,
          { backgroundColor: theme.colors.bg.screen },
        ]}
      >
        <View style={[styles.header, { paddingTop: insets.top }]}>
          <View style={styles.headerRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Назад"
              onPress={() => navigation.goBack()}
              style={styles.backButton}
            >
              <Icon name="chevron-left" size={24} color="icon/default" />
            </Pressable>
            <Text variant="h3">Заявка №{issueId}</Text>
          </View>
        </View>

        <View style={styles.message}>
          <Icon name="circle-alert" size={36} color="text/secondary" />
          <Text variant="h3">Не вдалося завантажити заявку</Text>
          <Text variant="body" color="secondary">
            Перевір з&apos;єднання та спробуй ще раз.
          </Text>
          <Button label="Повторити" onPress={() => issueQuery.refetch()} />
          <Button
            label="Назад"
            variant="secondary"
            onPress={() => navigation.goBack()}
          />
        </View>
      </View>
    );
  }

  const status = issueStatusToChipStatus[issue.status];

  const masterName = master
    ? `${master.firstName} ${master.lastName}`
    : assignedMaster?.name ?? 'Майстер';

  const masterRating = master?.rating ?? normalizeRating(assignedMaster?.rating);
  const masterPhone = master?.phone ?? null;

  const masterCardContent = assignedMaster ? (
    <>
      <View style={styles.masterInfo}>
        {assignedMasterId > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Профіль майстра ${masterName}`}
            onPress={() =>
              navigation.navigate('MasterProfile', {
                masterId: assignedMasterId,
              })
            }
            style={({ pressed }) => [
              styles.masterInfoPressable,
              pressed && styles.masterInfoPressed,
            ]}
          >
            <MasterAvatar
              name={masterName}
              styles={styles}
              theme={theme}
            />
            <View style={styles.masterDetails}>
              <Text variant="bodyBold" numberOfLines={1}>
                {masterName}
              </Text>
              <Text variant="caption" color="secondary" numberOfLines={1}>
                Майстер
                {masterRating !== null
                  ? ` · ★ ${formatRating(masterRating)}`
                  : ''}
              </Text>
            </View>
            <Icon name="chevron-right" size={24} color="text/secondary" />
          </Pressable>
        ) : (
          <>
            <MasterAvatar name={masterName} styles={styles} theme={theme} />
            <View style={styles.masterDetails}>
              <Text variant="bodyBold" numberOfLines={1}>
                {masterName}
              </Text>
              <Text variant="caption" color="secondary" numberOfLines={1}>
                Майстер
                {masterRating !== null
                  ? ` · ★ ${formatRating(masterRating)}`
                  : ''}
              </Text>
            </View>
          </>
        )}
      </View>

      <View style={styles.masterDivider} />

      {masterPhone ? (
        <View style={styles.phoneRow}>
          <Icon name="phone" size={24} color="text/secondary" />
          <Text
            variant="body"
            numberOfLines={1}
            style={styles.phoneNumber}
          >
            {masterPhone}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Подзвонити"
            onPress={() => Linking.openURL(`tel:${masterPhone}`)}
            hitSlop={8}
          >
            <Text variant="bodyBold" color="brand">
              Подзвонити
            </Text>
          </Pressable>
        </View>
      ) : masterQuery.isLoading ? (
        <ActivityIndicator color={theme.colors.bg.brand} />
      ) : null}
    </>
  ) : null;

  return (
    <View
      style={[
        styles.screen,
        { backgroundColor: theme.colors.bg.screen },
      ]}
    >
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <View style={styles.headerRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Назад"
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <Icon name="chevron-left" size={24} color="icon/default" />
          </Pressable>

          <View style={styles.headerTitles}>
            <Text variant="h3" numberOfLines={1}>
              Заявка №{issue.id}
            </Text>
            <Text variant="labelMono" color="secondary">
              СТВОРЕНА {formatHeaderDate(issue.created_at)}
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Card style={styles.requestCard}>
          <View style={styles.cardHeader}>
            <Text variant="caption" color="secondary">
              {category?.name ?? 'Категорія'}
            </Text>
            {status ? <StatusChip status={status} /> : null}
          </View>

          <Text variant="h3">{issue.title || initialTitle}</Text>

          {issue.description ? (
            <Text variant="bodySmall" color="secondary">
              {issue.description}
            </Text>
          ) : null}

          {issue.address ? (
            <InfoRow icon="map-pin" text={issue.address} />
          ) : null}

          {issue.district ? (
            <InfoRow icon="map-pin" text={issue.district} />
          ) : null}
        </Card>

        {masterCardContent ? (
          <Card style={styles.masterCard}>{masterCardContent}</Card>
        ) : null}

        <Card style={styles.timelineCard}>
          <Text variant="bodyBold" style={styles.timelineTitle}>
            Статус
          </Text>

          <View style={styles.timelineList}>
            {TIMELINE_STEPS.map((step) => {
              const reached = issue.timeline.some(
                (event) => event.status === step.status,
              );

              const event = issue.timeline
                .filter((item) => item.status === step.status)
                .sort(
                  (a, b) =>
                    new Date(a.created_at).getTime() -
                    new Date(b.created_at).getTime(),
                )[0];

              const isCompleted =
                issue.status === 'done' && step.status === 'done';
              const dotColor = isCompleted
                ? theme.colors.text.success
                : theme.colors.bg.brand;

              return (
                <View key={step.status} style={styles.timelineRow}>
                  <View
                    style={[
                      styles.timelineDot,
                      {
                        backgroundColor: reached
                          ? dotColor
                          : theme.colors.bg.subtle,
                        borderColor: reached
                          ? dotColor
                          : theme.colors.border.default,
                      },
                    ]}
                  >
                    {reached ? (
                      <Icon
                        name="check"
                        size={10}
                        strokeWidth={1.5}
                        color="text/onBrand"
                      />
                    ) : null}
                  </View>

                  <View style={styles.timelineText}>
                    <Text
                      variant="bodyBold"
                      color={reached ? 'primary' : 'disabled'}
                    >
                      {step.label}
                    </Text>

                    {reached && event ? (
                      <Text variant="caption" color="secondary">
                        {formatShortDateTime(new Date(event.created_at))}
                      </Text>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>

          {issue.status === 'declined' || issue.status === 'cancelled' ? (
            <Text variant="caption" color="secondary">
              {issue.status === 'declined'
                ? 'Заявку відхилено'
                : 'Заявку скасовано'}
            </Text>
          ) : null}
        </Card>

          {isMaster && issue.status === 'accepted' ? (
          <Button
            label="Почати роботу"
            loading={updateStatusMutation.isPending}
            onPress={() => updateStatusMutation.mutate('start')}
          />
        ) : null}

        {isMaster && issue.status === 'in_progress' ? (
          <Button
            label="Завершити роботу"
            loading={updateStatusMutation.isPending}
            onPress={() => updateStatusMutation.mutate('complete')}
          />
        ) : null}

        {isMaster && updateStatusMutation.isError ? (
          <Text variant="caption" color="error">
            Не вдалося оновити статус. Спробуй ще раз.
          </Text>
        ) : null}

        {issue.status === 'done' ? (
          <Button
            label="Оцінити роботу"
            onPress={() =>
              navigation.navigate('Review', {
                issueId: issue.id,
                title: issue.title,
                target: issue.review_target ?? undefined,
              })
            }
          />
        ) : null}
      </ScrollView>
    </View>
  );
}

function MasterAvatar({
  name,
  styles,
  theme,
}: {
  name: string;
  styles: ReturnType<typeof createStyles>;
  theme: ReturnType<typeof useTheme>;
}) {
  return (
    <LinearGradient
      colors={[theme.colors.bg.brand, theme.colors.bg.brandPressed]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.masterAvatar}
    >
      <Text
        variant="h2"
        color="onBrand"
        style={styles.masterInitials}
      >
        {getInitials(name)}
      </Text>
    </LinearGradient>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>) {
  return StyleSheet.create({
    screen: {
      flex: 1,
    },
    center: {
      alignItems: 'center',
      justifyContent: 'center',
      gap: 12,
    },
    header: {
      backgroundColor: theme.colors.bg.surface,
    },
    headerRow: {
      height: 56,
      paddingTop: 2,
      paddingLeft: 8,
      paddingRight: 20,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    backButton: {
      width: 40,
      height: 40,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTitles: {
      flex: 1,
      gap: 0,
    },
    content: {
      paddingTop: 16,
      paddingHorizontal: 20,
      paddingBottom: 24,
      gap: 12,
    },
    requestCard: {
      padding: 16,
      gap: 8,
      borderRadius: 24,
      borderColor: theme.colors.border.default,
      backgroundColor: theme.colors.bg.surface,
      shadowColor: theme.colors.text.primary,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
      elevation: 2,
    },
    cardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    masterCard: {
      padding: 16,
      gap: 0,
      borderRadius: 24,
      borderColor: theme.colors.border.default,
      backgroundColor: theme.colors.bg.surface,
      shadowColor: theme.colors.text.primary,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
      elevation: 2,
    },
    masterInfo: {
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    masterInfoPressable: {
      flex: 1,
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    masterInfoPressed: {
      opacity: 0.7,
    },
    masterAvatar: {
      width: 44,
      height: 44,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    masterInitials: {
      fontSize: 14,
      lineHeight: 24,
      letterSpacing: -0.28,
    },
    masterDetails: {
      flex: 1,
      gap: 0,
    },
    masterDivider: {
      height: 1,
      backgroundColor: theme.colors.border.default,
      marginVertical: 12,
    },
    phoneRow: {
      minHeight: 24,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    phoneNumber: {
      flex: 1,
    },
    timelineCard: {
      padding: 16,
      gap: 0,
      borderRadius: 24,
      borderColor: theme.colors.border.default,
      backgroundColor: theme.colors.bg.surface,
      shadowColor: theme.colors.text.primary,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
      elevation: 2,
    },
    timelineTitle: {
      marginBottom: 16,
    },
    timelineList: {
      gap: 14,
    },
    timelineRow: {
      minHeight: 38,
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
    },
    timelineDot: {
      width: 24,
      height: 24,
      borderRadius: 12,
      borderWidth: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    timelineText: {
      flex: 1,
      gap: 0,
    },
    message: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
      gap: 16,
    },
  });
}
