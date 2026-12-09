import { AppState, Text, type AppStateStatus } from 'react-native';
import { QueryClient, QueryClientProvider, focusManager } from '@tanstack/react-query';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { act, render, screen } from '@testing-library/react-native';
import * as client from '../api/client';
import { INCOMING_REQUESTS_POLL_MS } from '../src/api/masterRequests';
import MasterHomeScreen from './MasterHomeScreen';

jest.mock('../api/client', () => ({
  ...jest.requireActual('../api/client'),
  apiGet: jest.fn(),
  apiRequest: jest.fn(),
}));

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

jest.mock('../src/auth/AuthProvider', () => ({
  useAuth: () => ({
    state: {
      status: 'signedIn',
      user: {
        id: 7,
        email: 'master@example.com',
        firstName: 'Андрій',
        lastName: 'Коваль',
        phone: null,
        address: null,
        role: 'master',
        isActive: true,
      },
    },
  }),
}));

jest.mock('../src/api/masterProfile', () => ({
  ...jest.requireActual('../src/api/masterProfile'),
  useMyMasterProfile: () => ({ data: { isVolunteer: false, city: null }, isError: false }),
}));

jest.mock('../src/api/categories', () => ({
  ...jest.requireActual('../src/api/categories'),
  useCategories: () => ({ data: [], isError: false }),
}));

const apiGet = jest.mocked(client.apiGet);

const REQUEST_5 = {
  id: 5,
  title: 'Не працює бойлер',
  status: 'sent',
  client_first_name: 'Ірина',
  district: 'Центр',
  time_ago: 'щойно',
  created_at: '2026-12-08T13:00:00Z',
  category_id: null,
};

type Tabs = { home: undefined; profile: undefined };
const Tab = createBottomTabNavigator<Tabs>();

function ProfileTab() {
  return <Text>Профіль</Text>;
}

async function renderMasterTabs(
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  }),
) {
  const navigation = createNavigationContainerRef<Tabs>();
  await render(
    <QueryClientProvider client={queryClient}>
      <NavigationContainer ref={navigation}>
        <Tab.Navigator screenOptions={{ headerShown: false }}>
          <Tab.Screen name="home" component={MasterHomeScreen} />
          <Tab.Screen name="profile" component={ProfileTab} />
        </Tab.Navigator>
      </NavigationContainer>
    </QueryClientProvider>,
  );
  return { navigation, queryClient };
}

function requestCalls() {
  return apiGet.mock.calls.filter(([path]) => path === '/masters/me/requests?status=sent').length;
}

// Спершу список порожній; заявка №5 приходить, поки майстер дивиться на щось інше.
function serveRequestsAfterFirstLoad() {
  let served = 0;
  apiGet.mockImplementation((async (path: string) => {
    if (path === '/masters/me/requests?status=sent') {
      served += 1;
      return served === 1 ? [] : [REQUEST_5];
    }
    throw new Error(`Unexpected GET ${path}`);
  }) as never);
}

afterEach(() => {
  jest.useRealTimers();
});

describe('MasterHomeScreen keeps incoming requests fresh', () => {
  beforeEach(() => {
    apiGet.mockReset();
    serveRequestsAfterFirstLoad();
  });

  it('shows a request that arrived while the master was on another tab', async () => {
    const { navigation } = await renderMasterTabs();
    expect(await screen.findByText('Щойно клієнт надішле вам заявку, вона зʼявиться тут.')).toBeTruthy();
    expect(requestCalls()).toBe(1);

    await act(async () => navigation.navigate('profile'));
    await act(async () => navigation.navigate('home'));

    expect(await screen.findByText('Не працює бойлер')).toBeTruthy();
    expect(screen.getByRole('header', { name: '1 нова заявка' })).toBeTruthy();
    expect(requestCalls()).toBe(2);
  });

  it('checks for new requests every 30 seconds while the home tab is open', async () => {
    jest.useFakeTimers();
    const { navigation } = await renderMasterTabs();
    expect(await screen.findByText('Щойно клієнт надішле вам заявку, вона зʼявиться тут.')).toBeTruthy();

    await act(async () => {
      jest.advanceTimersByTime(INCOMING_REQUESTS_POLL_MS);
    });
    expect(await screen.findByText('Не працює бойлер')).toBeTruthy();
    expect(requestCalls()).toBe(2);

    // На іншій вкладці головна не опитує сервер.
    await act(async () => navigation.navigate('profile'));
    await act(async () => {
      jest.advanceTimersByTime(INCOMING_REQUESTS_POLL_MS * 3);
    });
    expect(requestCalls()).toBe(2);
  });
});

describe('MasterHomeScreen with the app query client', () => {
  beforeEach(() => {
    apiGet.mockReset();
    serveRequestsAfterFirstLoad();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    focusManager.setFocused(undefined);
  });

  it('shows a new request after the app returns from the background on the same tab', async () => {
    // Слухаємо AppState до того, як застосунковий queryClient підключить до нього focusManager.
    const appStateListeners: ((status: AppStateStatus) => void)[] = [];
    jest.spyOn(AppState, 'addEventListener').mockImplementation((type, listener) => {
      if (type === 'change') {
        appStateListeners.push(listener as (status: AppStateStatus) => void);
      }
      return { remove: jest.fn() } as ReturnType<typeof AppState.addEventListener>;
    });
    const { queryClient } =
      jest.requireActual<typeof import('../src/api/queryClient')>('../src/api/queryClient');
    const emitAppState = async (status: AppStateStatus) => {
      await act(async () => appStateListeners.forEach((listener) => listener(status)));
    };

    jest.useFakeTimers();
    try {
      await renderMasterTabs(queryClient);
      expect(
        await screen.findByText('Щойно клієнт надішле вам заявку, вона зʼявиться тут.'),
      ).toBeTruthy();
      expect(requestCalls()).toBe(1);

      // У фоні головна не опитує сервер, навіть коли минає 30 секунд.
      await emitAppState('background');
      await act(async () => {
        jest.advanceTimersByTime(INCOMING_REQUESTS_POLL_MS * 2);
      });
      expect(requestCalls()).toBe(1);

      // Майстер повертається в застосунок на ту саму вкладку.
      await emitAppState('active');
      expect(await screen.findByText('Не працює бойлер')).toBeTruthy();
      expect(requestCalls()).toBe(2);
    } finally {
      queryClient.clear();
    }
  });
});
