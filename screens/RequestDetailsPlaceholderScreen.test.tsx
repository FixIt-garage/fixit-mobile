import type { PropsWithChildren } from 'react';
import { Linking } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import RequestDetailsScreen from './RequestDetailsPlaceholderScreen';
import { useCategories } from '../src/api/categories';
import { useIssueDetails, useUpdateIssueStatus } from '../src/api/issues';
import { useMasterPublic } from '../src/api/masterPublic';
import { ThemeProvider } from '../src/theme';
import { AuthContextProvider } from '../src/auth/AuthProvider';
import type { User } from '../src/auth/api';

jest.mock('../src/api/categories', () => ({
  useCategories: jest.fn(),
}));

jest.mock('../src/api/issues', () => ({
  useIssueDetails: jest.fn(),
  useUpdateIssueStatus: jest.fn(),
}));

jest.mock('../src/api/masterPublic', () => ({
  useMasterPublic: jest.fn(),
}));

const mockedUseCategories = jest.mocked(useCategories);
const mockedUseIssueDetails = jest.mocked(useIssueDetails);
const mockedUseUpdateIssueStatus = jest.mocked(useUpdateIssueStatus);
const mockedUseMasterPublic = jest.mocked(useMasterPublic);

const mockNavigate = jest.fn();
const mockGoBack = jest.fn();

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
}));

jest.mock('../navigation/AppNavigator', () => ({}));

jest.mock('../components/BackBar', () => ({
  BackBar: ({ title }: { title: string }) => {
    const { Text } = require('react-native');
    return <Text>{title}</Text>;
  },
}));

jest.mock('../components/Avatar', () => ({
  Avatar: () => {
    const { View } = require('react-native');
    return <View testID="master-avatar" />;
  },
}));

jest.mock('../components/Button', () => ({
  Button: ({ label, onPress }: { label: string; onPress?: () => void }) => {
    const { Pressable, Text } = require('react-native');
    return (
      <Pressable accessibilityRole="button" onPress={onPress}>
        <Text>{label}</Text>
      </Pressable>
    );
  },
}));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false, gcTime: Infinity },
  },
});

const mockClientUser: User = {
  id: 1,
  email: 'client@test.com',
  firstName: 'Тест',
  lastName: 'Клієнт',
  phone: null,
  address: null,
  role: 'client',
  isActive: true,
};

const mockMasterUser: User = {
  id: 12,
  email: 'master@test.com',
  firstName: 'Андрій',
  lastName: 'Мельник',
  phone: null,
  address: null,
  role: 'master',
  isActive: true,
};

let mockAuthUser: User = mockClientUser;

function Wrapper({ children }: PropsWithChildren) {
  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 0, right: 0, bottom: 0, left: 0 },
        }}
      >
        <ThemeProvider>
          <AuthContextProvider
            value={{
              state: { status: 'signedIn', user: mockAuthUser },
              signIn: async () => {},
              signUp: async () => {},
              signOut: async () => {},
            }}
          >
            {children}
          </AuthContextProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}

const mockIssue = {
  id: 1024,
  title: 'Пральна машина не зливає воду',
  description: 'Bosch Serie 4. Помилка E18.',
  category_id: 1,
  address: 'вул. Наукова, 10',
  district: 'Сихівський район',
  status: 'in_progress' as const,
  owner_id: 1,
  assignee_master_id: 12,
  assignee_company_id: null,
  created_at: '2026-10-21T10:00:00Z',
  updated_at: '2026-10-22T12:00:00Z',
  timeline: [
    {
      id: 1,
      status: 'sent' as const,
      created_at: '2026-10-21T10:00:00Z',
      actor_id: 1,
    },
    {
      id: 2,
      status: 'accepted' as const,
      created_at: '2026-10-21T11:00:00Z',
      actor_id: 12,
    },
    {
      id: 3,
      status: 'in_progress' as const,
      created_at: '2026-10-22T12:00:00Z',
      actor_id: 12,
    },
  ],
  assigned_master: {
    name: 'Андрій Мельник',
    rating: 4.8,
  },
};

const mockMaster = {
  id: 12,
  publicId: 247,
  firstName: 'Андрій',
  lastName: 'Мельник',
  avatarUrl: null,
  city: 'Львів',
  district: 'Сихівський район',
  experienceYears: 7,
  callOutPrice: 300,
  schedule: 'Пн–Сб, 9:00–19:00',
  isVolunteer: true,
  rating: 4.8,
  reviewsCount: 32,
  specializations: ['Побутова техніка', 'Електрика'],
  phone: '+380671234567',
};

const navigation = {
  navigate: mockNavigate,
  goBack: mockGoBack,
} as never;

const route = {
  key: 'RequestDetails-test',
  name: 'RequestDetails',
  params: { issueId: 1024, title: mockIssue.title },
} as never;

describe('RequestDetailsPlaceholderScreen', () => {
  const mockMutate = jest.fn();
  beforeEach(() => {
    queryClient.clear();
    jest.clearAllMocks();
    mockAuthUser = mockClientUser;

    mockedUseUpdateIssueStatus.mockReturnValue({
      isPending: false,
      isError: false,
      mutate: mockMutate,
    } as unknown as ReturnType<typeof useUpdateIssueStatus>);
    jest.spyOn(Linking, 'openURL').mockResolvedValue('' as never);

    mockedUseCategories.mockReturnValue({
      data: [{ id: 1, name: 'Побутова техніка', parentId: null }],
    } as ReturnType<typeof useCategories>);

    mockedUseIssueDetails.mockReturnValue({
      data: mockIssue,
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    } as unknown as ReturnType<typeof useIssueDetails>);

    mockedUseMasterPublic.mockReturnValue({
      data: mockMaster,
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof useMasterPublic>);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders issue details, category, address and timeline', async () => {
    await render(
      <RequestDetailsScreen navigation={navigation} route={route} />,
      { wrapper: Wrapper },
    );

    expect(screen.getByText('Заявка №1024')).toBeTruthy();
    expect(screen.getByText('Пральна машина не зливає воду')).toBeTruthy();
    expect(screen.getByText('Bosch Serie 4. Помилка E18.')).toBeTruthy();
    expect(screen.getByText('Побутова техніка')).toBeTruthy();
    expect(screen.getByText('вул. Наукова, 10')).toBeTruthy();

    expect(screen.getByText('Надіслана')).toBeTruthy();
    expect(screen.getByText('Прийнята майстром')).toBeTruthy();
    expect(screen.getByText('В роботі')).toBeTruthy();
    expect(screen.getByText('Виконана')).toBeTruthy();
  });

  it('formats assigned master string rating while master profile is loading', async () => {
    mockedUseIssueDetails.mockReturnValue({
      data: {
        ...mockIssue,
        assigned_master: {
          name: 'Андрій Мельник',
          rating: '4.80',
        },
      },
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    } as unknown as ReturnType<typeof useIssueDetails>);

    mockedUseMasterPublic.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
    } as unknown as ReturnType<typeof useMasterPublic>);

    await render(
      <RequestDetailsScreen navigation={navigation} route={route} />,
      { wrapper: Wrapper },
    );

    expect(screen.getByText('Майстер · ★ 4,8')).toBeTruthy();
  });

  it('opens master profile when the master row is pressed', async () => {
    await render(
      <RequestDetailsScreen navigation={navigation} route={route} />,
      { wrapper: Wrapper },
    );

    fireEvent.press(
      screen.getByRole('button', {
        name: 'Профіль майстра Андрій Мельник',
      }),
    );

    expect(mockNavigate).toHaveBeenCalledWith('MasterProfile', {
      masterId: 12,
    });
  });

  it('calls the master without navigating to the profile', async () => {
    await render(
      <RequestDetailsScreen navigation={navigation} route={route} />,
      { wrapper: Wrapper },
    );

    fireEvent.press(screen.getByText('Подзвонити'));

    await waitFor(() => {
      expect(Linking.openURL).toHaveBeenCalledWith('tel:+380671234567');
    });

    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it.each([
    ['sent', 1],
    ['accepted', 2],
    ['in_progress', 3],
  ] as const)(
    'shows the correct timeline without an unavailable chat action for %s status',
    async (status, expectedEvents) => {
      const timeline = mockIssue.timeline.slice(0, expectedEvents);

      mockedUseIssueDetails.mockReturnValue({
        data: { ...mockIssue, status, timeline },
        isLoading: false,
        isError: false,
        refetch: jest.fn(),
      } as unknown as ReturnType<typeof useIssueDetails>);

      await render(
        <RequestDetailsScreen navigation={navigation} route={route} />,
        { wrapper: Wrapper },
      );

      expect(screen.getAllByText(/\d{2}:\d{2}/)).toHaveLength(expectedEvents);

      expect(screen.getByText('Надіслана')).toBeTruthy();
      expect(screen.getByText('Прийнята майстром')).toBeTruthy();
      expect(screen.getByText('В роботі')).toBeTruthy();
      expect(screen.getByText('Виконана')).toBeTruthy();

      expect(screen.queryByText('Написати майстру')).toBeNull();
      expect(screen.queryByText('Почати роботу')).toBeNull();
      expect(screen.queryByText('Завершити роботу')).toBeNull();
      expect(screen.queryByText('Оцінити роботу')).toBeNull();
      expect(mockNavigate).not.toHaveBeenCalled();
    },
  );

  it('allows master to start an accepted request', async () => {
    mockAuthUser = mockMasterUser;

    mockedUseIssueDetails.mockReturnValue({
      data: { ...mockIssue, status: 'accepted' },
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    } as unknown as ReturnType<typeof useIssueDetails>);

    await render(
      <RequestDetailsScreen navigation={navigation} route={route} />,
      { wrapper: Wrapper },
    );

    fireEvent.press(screen.getByText('Почати роботу'));

    expect(mockMutate).toHaveBeenCalledWith('start');
  });

  it('allows master to complete an in-progress request', async () => {
    mockAuthUser = mockMasterUser;

    await render(
      <RequestDetailsScreen navigation={navigation} route={route} />,
      { wrapper: Wrapper },
    );

    fireEvent.press(screen.getByText('Завершити роботу'));

    expect(mockMutate).toHaveBeenCalledWith('complete');
  });

  it('does not show review action to master after completion', async () => {
    mockAuthUser = mockMasterUser;

    mockedUseIssueDetails.mockReturnValue({
      data: { ...mockIssue, status: 'done' },
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    } as unknown as ReturnType<typeof useIssueDetails>);

    await render(
      <RequestDetailsScreen navigation={navigation} route={route} />,
      { wrapper: Wrapper },
    );

    expect(screen.queryByText('Оцінити роботу')).toBeNull();
  });

  it('shows the completed timeline and opens the review', async () => {
    mockedUseIssueDetails.mockReturnValue({
      data: {
        ...mockIssue,
        status: 'done',
        timeline: [
          ...mockIssue.timeline,
          {
            id: 4,
            status: 'done' as const,
            created_at: '2026-10-23T13:00:00Z',
            actor_id: 12,
          },
        ],
      },
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    } as unknown as ReturnType<typeof useIssueDetails>);

    await render(
      <RequestDetailsScreen navigation={navigation} route={route} />,
      { wrapper: Wrapper },
    );

    expect(screen.getAllByText(/\d{2}:\d{2}/)).toHaveLength(4);

    expect(screen.getByText('Надіслана')).toBeTruthy();
    expect(screen.getByText('Прийнята майстром')).toBeTruthy();
    expect(screen.getByText('В роботі')).toBeTruthy();
    expect(screen.getByText('Виконана')).toBeTruthy();

    await fireEvent.press(screen.getByText('Оцінити роботу'));

    expect(mockNavigate).toHaveBeenCalledWith('Review', {
      issueId: 1024,
      title: 'Пральна машина не зливає воду',
      target: undefined,
    });
  });

  it('passes the real review target to the review form', async () => {
    mockedUseIssueDetails.mockReturnValue({
      data: {
        ...mockIssue,
        status: 'done',
        assignee_company_id: null,
        review_target: { kind: 'service_center', name: 'ТехноСервіс' },
      },
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    } as unknown as ReturnType<typeof useIssueDetails>);

    await render(
      <RequestDetailsScreen navigation={navigation} route={route} />,
      { wrapper: Wrapper },
    );

    await fireEvent.press(screen.getByText('Оцінити роботу'));

    expect(mockNavigate).toHaveBeenCalledWith('Review', {
      issueId: 1024,
      title: 'Пральна машина не зливає воду',
      target: { kind: 'service_center', name: 'ТехноСервіс' },
    });
  });
});
