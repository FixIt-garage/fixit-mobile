import { useMemo, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type {
  MainStackParamList,
  MainTabParamList,
} from '../navigation/AppNavigator';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../components/Button';
import { ChipGroup, type ChipOption } from '../components/ChipGroup';
import { RequestCard } from '../components/RequestCard';
import { issueStatusToChipStatus } from '../components/StatusChip';
import { Text } from '../components/Text';

import {
  useAcceptedRequests,
  type MasterRequest,
} from '../src/api/masterRequests';
import { useAuth } from '../src/auth/AuthProvider';
import { useCategories } from '../src/api/categories';
import { useTheme } from '../src/theme';

type RequestFilter = 'all' | 'accepted' | 'inProgress';

const FILTER_OPTIONS: readonly ChipOption<RequestFilter>[] = [
  { value: 'all', label: 'Усі' },
  { value: 'accepted', label: 'Прийняті' },
  { value: 'inProgress', label: 'У роботі' },
];

type MasterRequestsViewProps = {
  requests: MasterRequest[];
  categories: { id: number; name: string; parentId: number | null }[];
  isLoading: boolean;
  isError: boolean;
  isRefreshing: boolean;
  onRefresh: () => void;
  onRetry: () => void;
  onOpenRequest: (request: MasterRequest) => void;
};

export function MasterRequestsView({
  requests,
  categories,
  isLoading,
  isError,
  isRefreshing,
  onRefresh,
  onRetry,
  onOpenRequest,
}: MasterRequestsViewProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<RequestFilter>('all');

  const counts = useMemo(
    () => ({
      all: requests.length,
      accepted: requests.filter((item) => item.status === 'accepted').length,
      inProgress: requests.filter((item) => item.status === 'in_progress').length,
    }),
    [requests],
  );

  const filterOptions = useMemo(
    () =>
      FILTER_OPTIONS.map((option) => ({
        ...option,
        label: `${option.label} · ${counts[option.value]}`,
      })),
    [counts],
  );

  const filteredRequests = useMemo(
    () =>
      requests.filter((request) => {
        if (filter === 'accepted') return request.status === 'accepted';
        if (filter === 'inProgress') return request.status === 'in_progress';
        return true;
      }),
    [requests, filter],
  );

  const categoryName = (categoryId: number | null) =>
    categoryId === null
      ? 'Інша категорія'
      : categories.find((category) => category.id === categoryId)?.name ??
        'Інша категорія';

  const renderEmpty = () => {
    if (isLoading) {
      return (
        <ActivityIndicator
          color={theme.colors.role.master}
          style={styles.loader}
        />
      );
    }

    if (isError) {
      return (
        <View style={styles.emptyContainer}>
          <Text variant="body" color="secondary">
            Не вдалося завантажити заявки.
          </Text>
          <Button
            label="Спробувати ще раз"
            variant="secondary"
            onPress={onRetry}
          />
        </View>
      );
    }

    if (requests.length === 0) {
      return (
        <View style={styles.emptyState}>
          <Text variant="h2" color="primary" style={styles.emptyTitle}>
            Поки що немає прийнятих заявок
          </Text>
          <Text variant="body" color="secondary" style={styles.emptyDescription}>
            Коли ви приймете заявку, вона зʼявиться тут.
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.emptyContainer}>
        <Text variant="body" color="secondary">
          За цим фільтром заявок немає.
        </Text>
      </View>
    );
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.bg.screen },
      ]}
    >
      <View style={[styles.header, { paddingTop: Math.max(insets.top, theme.spacing.md) }]}>
        <Text variant="h1" color="primary">
          Мої заявки
        </Text>
        <Text variant="body" color="secondary">
          Прийняті заявки та поточні роботи
        </Text>
      </View>

      <View style={styles.content}>
        <View style={styles.filters}>
          <ChipGroup
            mode="single"
            value={filter}
            onChange={setFilter}
            options={filterOptions}
            accent="master"
          />
        </View>

        <FlatList
          data={filteredRequests}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <RequestCard
              category={categoryName(item.categoryId)}
              title={item.title}
              status={issueStatusToChipStatus[item.status] ?? 'accepted'}
              date={item.createdAt}
              meta={[
                item.clientFirstName,
                item.district,
                item.timeAgo,
              ].filter(Boolean).join(' · ')}
              onPress={() => onOpenRequest(item)}
              style={styles.requestCard}
            />
          )}
          contentContainerStyle={[
            styles.listContent,
            filteredRequests.length === 0 && styles.emptyListContent,
          ]}
          ItemSeparatorComponent={() => <View style={{ height: theme.spacing.md }} />}
          ListEmptyComponent={renderEmpty}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              tintColor={theme.colors.role.master}
            />
          }
          showsVerticalScrollIndicator={false}
        />
      </View>
    </View>
  );
}

export default function MasterRequestsScreen() {
  const navigation =
    useNavigation<
      CompositeNavigationProp<
        BottomTabNavigationProp<MainTabParamList, 'requests'>,
        NativeStackNavigationProp<MainStackParamList>
      >
    >();

  const { state } = useAuth();
  const userId = state.status === 'signedIn' ? state.user.id : undefined;

  const requestsQuery = useAcceptedRequests(userId);
  const categoriesQuery = useCategories();

  return (
    <MasterRequestsView
      requests={requestsQuery.data ?? []}
      categories={categoriesQuery.data ?? []}
      isLoading={requestsQuery.isLoading}
      isError={requestsQuery.isError}
      isRefreshing={requestsQuery.isRefetching && !requestsQuery.isLoading}
      onRefresh={() => {
        void Promise.all([
          requestsQuery.refetch(),
          categoriesQuery.refetch(),
        ]);
      }}
      onRetry={() => {
        void requestsQuery.refetch();
      }}
      onOpenRequest={(request) =>
        navigation.navigate('RequestDetails', {
          issueId: request.id,
          title: request.title,
        })
      }
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 6,
  },
  content: {
    flex: 1,
    paddingTop: 16,
    paddingHorizontal: 20,
  },
  filters: {
    marginBottom: 16,
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: 24,
  },
  emptyListContent: {
    flex: 1,
    justifyContent: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingTop: 48,
    paddingHorizontal: 12,
  },
  emptyState: {
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  emptyTitle: {
    textAlign: 'center',
  },
  emptyDescription: {
    marginTop: 12,
    textAlign: 'center',
  },
  loader: {
    marginTop: 48,
  },
  requestCard: {
    width: '100%',
  },
});
