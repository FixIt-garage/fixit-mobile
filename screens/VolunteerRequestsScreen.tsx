import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useMemo } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';

import { BackBar } from '../components/BackBar';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { Text } from '../components/Text';
import { VolunteerRequestCard } from '../components/VolunteerRequestCard';
import type { MainStackParamList } from '../navigation/AppNavigator';
import { useMyProfile } from '../src/api/profile';
import { useVolunteerRequests } from '../src/api/volunteer';
import { useTheme } from '../src/theme';

export default function VolunteerRequestsScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const theme = useTheme();

  const profile = useMyProfile();
  const city = profile.data?.city ?? null;
  const query = useVolunteerRequests(city, Boolean(city));

  const items = useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data],
  );

  const isForbidden =
    (query.error as { status?: number } | null)?.status === 403;

  const renderEmpty = () => {
    if (profile.isLoading || query.isLoading) {
      return (
        <ActivityIndicator
          color={theme.colors.text.brand}
          style={styles.loader}
        />
      );
    }

    if (!city) {
      return (
        <View style={styles.message}>
          <Text variant="body" color="secondary" style={styles.center}>
            Вкажіть місто в профілі, щоб бачити волонтерські запити.
          </Text>
          <Button
            label="Заповнити"
            variant="secondary"
            onPress={() => navigation.navigate('MasterProfileSetup')}
          />
        </View>
      );
    }

    if (isForbidden) {
      return (
        <View style={styles.message}>
          <Text variant="body" color="secondary" style={styles.center}>
            Запити доступні лише майстрам-волонтерам. Увімкніть «Я волонтер» у
            профілі.
          </Text>
        </View>
      );
    }

    if (query.isError) {
      return (
        <View style={styles.message}>
          <Text variant="body" color="secondary" style={styles.center}>
            Не вдалося завантажити волонтерські запити.
          </Text>
          <Button
            label="Спробувати ще раз"
            variant="secondary"
            onPress={() => void query.refetch()}
          />
        </View>
      );
    }

    return (
      <View style={styles.message}>
        <Text variant="body" color="secondary" style={styles.center}>
          Поки немає волонтерських запитів у вашому місті.
        </Text>
      </View>
    );
  };

  return (
    <View
      style={[styles.container, { backgroundColor: theme.colors.bg.screen }]}
    >
      <BackBar title="Волонтерські запити" />

      <View
        style={[
          styles.subtitle,
          {
            backgroundColor: theme.colors.bg.surface,
            paddingHorizontal: theme.layout.screenPadding,
          },
        ]}
      >
        <Text variant="bodySmall" color="secondary">
          {city ? `${city} · для майстрів-волонтерів` : 'для майстрів-волонтерів'}
        </Text>
      </View>

      <FlatList
        testID="volunteer-requests-list"
        data={items}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <VolunteerRequestCard
            organization={item.organizationName}
            title={item.title}
            date={item.eventDate}
            place={item.place}
            joined={item.joined}
            needed={item.needed}
            onPress={() =>
              navigation.navigate('VolunteerRequestDetails', {
                requestId: item.id,
                title: item.title,
              })
            }
          />
        )}
        ListHeaderComponent={
          query.data !== undefined ? (
            <View
              style={[
                styles.note,
                { backgroundColor: theme.colors.bg.successSoft },
              ]}
            >
              <Icon name="flag" size={16} color="text/success" />
              <Text variant="bodySmall" style={styles.noteText}>
                Ви бачите ці запити, бо увімкнули «Я волонтер»
              </Text>
            </View>
          ) : undefined
        }
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={
          query.isFetchNextPageError ? (
            <View style={styles.footerError}>
              <Text variant="bodySmall" color="secondary" style={styles.center}>
                Не вдалося завантажити наступні запити.
              </Text>
              <Button
                label="Спробувати ще раз"
                variant="secondary"
                onPress={() => void query.fetchNextPage()}
              />
            </View>
          ) : query.isFetchingNextPage ? (
            <ActivityIndicator
              color={theme.colors.text.brand}
              style={styles.loader}
            />
          ) : undefined
        }
        ItemSeparatorComponent={() => (
          <View style={{ height: theme.spacing.md }} />
        )}
        onEndReached={() => {
          if (
            query.hasNextPage &&
            !query.isFetchingNextPage &&
            !query.isFetchNextPageError
          ) {
            void query.fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.4}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching && !query.isFetchingNextPage}
            onRefresh={() => {
              if (city) {
                void query.refetch();
              }
            }}
            tintColor={theme.colors.text.brand}
          />
        }
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  subtitle: { paddingBottom: 12 },
  list: { flexGrow: 1, padding: 20, paddingBottom: 40 },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
  },
  noteText: { flex: 1 },
  message: { alignItems: 'center', gap: 16, paddingTop: 48 },
  center: { textAlign: 'center' },
  loader: { marginTop: 48 },
  footerError: { alignItems: 'center', gap: 12, paddingTop: 16 },
});
