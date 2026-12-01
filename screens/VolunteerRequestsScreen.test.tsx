import type { PropsWithChildren } from 'react';
import { useNavigation } from '@react-navigation/native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import VolunteerRequestsScreen from './VolunteerRequestsScreen';
import { apiGet } from '../api/client';
import { useMyProfile } from '../src/api/profile';
import { ThemeProvider } from '../src/theme';

jest.mock('../api/client', () => ({ apiGet: jest.fn() }));

jest.mock('../src/api/profile', () => ({ useMyProfile: jest.fn() }));

jest.mock('../src/api/mock', () => ({
  isMockMode: () => false,
  withMock: (real: () => Promise<unknown>) => real(),
}));

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: jest.fn(),
}));

const mockedApiGet = jest.mocked(apiGet);
const mockedUseMyProfile = jest.mocked(useMyProfile);
const mockedUseNavigation = jest.mocked(useNavigation);
const mockNavigate = jest.fn();
const mockGoBack = jest.fn();

function item(
  id: number,
  title: string,
  organization: string,
  joined: number,
  needed: number,
) {
  return {
    id,
    title,
    description: '',
    category_id: 1,
    address: null,
    city: 'Львів',
    district: 'Сихів',
    event_date: '2026-12-05T10:00:00Z',
    status: 'open',
    joined,
    needed,
    is_joined: false,
    organization: { id: 1, name: organization, is_verified: true },
  };
}

const LIST = {
  items: [
    item(1, 'Полагодити обігрівачі в притулку', 'БФ «Тепла хата»', 3, 5),
    item(
      2,
      'Відремонтувати пральну машину для родини переселенців',
      'ГО «Добрі руки»',
      1,
      2,
    ),
  ],
  total: 2,
  limit: 20,
  offset: 0,
};

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, gcTime: Infinity } },
});

function Wrapper({ children }: PropsWithChildren) {
  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 0, right: 0, bottom: 0, left: 0 },
        }}
      >
        <ThemeProvider>{children}</ThemeProvider>
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}

function profileWithCity(city: string | null) {
  mockedUseMyProfile.mockReturnValue({
    data: { city },
    isLoading: false,
    refetch: jest.fn(),
  } as never);
}

describe('VolunteerRequestsScreen', () => {
  beforeEach(() => {
    queryClient.clear();
    jest.clearAllMocks();
    mockedUseNavigation.mockReturnValue({
      navigate: mockNavigate,
      goBack: mockGoBack,
    } as never);
    profileWithCity('Львів');
    mockedApiGet.mockResolvedValue(LIST);
  });

  it('shows the top bar, the info note and the requests of the user city', async () => {
    await render(<VolunteerRequestsScreen />, { wrapper: Wrapper });

    expect(
      await screen.findByText('Полагодити обігрівачі в притулку'),
    ).toBeTruthy();
    expect(screen.getByText('Волонтерські запити')).toBeTruthy();
    expect(screen.getByText('Львів · для майстрів-волонтерів')).toBeTruthy();
    expect(screen.getByText(/Ви бачите ці запити/)).toBeTruthy();
    expect(screen.getByText('БФ «Тепла хата»')).toBeTruthy();
    expect(screen.getByText('3 з 5 майстрів')).toBeTruthy();
    expect(screen.getByText('1 з 2 майстрів')).toBeTruthy();
    expect(mockedApiGet).toHaveBeenCalledWith(
      expect.stringContaining(`city=${encodeURIComponent('Львів')}`),
    );
  });

  it('shows an empty state when there are no requests', async () => {
    mockedApiGet.mockResolvedValue({
      items: [],
      total: 0,
      limit: 20,
      offset: 0,
    });

    await render(<VolunteerRequestsScreen />, { wrapper: Wrapper });

    expect(
      await screen.findByText(
        'Поки немає волонтерських запитів у вашому місті.',
      ),
    ).toBeTruthy();
  });

  it('opens the details when a request is pressed', async () => {
    await render(<VolunteerRequestsScreen />, { wrapper: Wrapper });

    fireEvent.press(
      await screen.findByRole('button', {
        name: /Відремонтувати пральну машину/,
      }),
    );

    expect(mockNavigate).toHaveBeenCalledWith('VolunteerRequestDetails', {
      requestId: 2,
      title: 'Відремонтувати пральну машину для родини переселенців',
    });
  });

  it('goes back from the top bar', async () => {
    await render(<VolunteerRequestsScreen />, { wrapper: Wrapper });

    fireEvent.press(await screen.findByLabelText('Назад'));

    expect(mockGoBack).toHaveBeenCalled();
  });

  it('asks for a city and does not call the API without it', async () => {
    profileWithCity(null);

    await render(<VolunteerRequestsScreen />, { wrapper: Wrapper });

    expect(await screen.findByText(/Вкажіть місто в профілі/)).toBeTruthy();
    expect(mockedApiGet).not.toHaveBeenCalled();

    fireEvent.press(screen.getByText('Заповнити'));

    expect(mockNavigate).toHaveBeenCalledWith('MasterProfileSetup');
  });

  it('explains that only volunteer masters can see the requests', async () => {
    mockedApiGet.mockRejectedValue(
      Object.assign(new Error('Forbidden'), { status: 403 }),
    );

    await render(<VolunteerRequestsScreen />, { wrapper: Wrapper });

    expect(
      await screen.findByText(/доступні лише майстрам-волонтерам/),
    ).toBeTruthy();
    expect(screen.queryByText('Спробувати ще раз')).toBeNull();
    expect(screen.queryByText(/Ви бачите ці запити/)).toBeNull();
  });

  it('lets the user retry after an error', async () => {
    mockedApiGet.mockRejectedValueOnce(new Error('Network error'));

    await render(<VolunteerRequestsScreen />, { wrapper: Wrapper });

    expect(
      await screen.findByText('Не вдалося завантажити волонтерські запити.'),
    ).toBeTruthy();

    fireEvent.press(screen.getByText('Спробувати ще раз'));

    expect(
      await screen.findByText('Полагодити обігрівачі в притулку'),
    ).toBeTruthy();
  });

  it('keeps loaded cards and retries a failed next page', async () => {
    const page = (offset: number, items: ReturnType<typeof item>[]) => ({
      items,
      total: 25,
      limit: 20,
      offset,
    });
    const first = page(0, [
      item(1, 'Перший запит', 'БФ «Тепла хата»', 1, 5),
      item(2, 'Другий запит', 'ГО «Добрі руки»', 2, 4),
    ]);
    const second = page(20, [item(3, 'Третій запит', 'БФ «Тепла хата»', 3, 6)]);
    let failNextPage = true;

    mockedApiGet.mockImplementation((async (path: string) => {
      if (path.includes('offset=20')) {
        if (failNextPage) {
          failNextPage = false;
          throw new Error('Network error');
        }
        return second;
      }
      return first;
    }) as never);

    await render(<VolunteerRequestsScreen />, { wrapper: Wrapper });

    expect(await screen.findByText('Перший запит')).toBeTruthy();

    fireEvent(screen.getByTestId('volunteer-requests-list'), 'endReached');

    expect(
      await screen.findByText('Не вдалося завантажити наступні запити.'),
    ).toBeTruthy();
    expect(screen.getByText('Перший запит')).toBeTruthy();
    expect(screen.getByText('Другий запит')).toBeTruthy();

    fireEvent.press(screen.getByText('Спробувати ще раз'));

    expect(await screen.findByText('Третій запит')).toBeTruthy();
    expect(screen.getByText('Перший запит')).toBeTruthy();
    expect(
      screen.queryByText('Не вдалося завантажити наступні запити.'),
    ).toBeNull();
    expect(
      mockedApiGet.mock.calls.filter(([path]) =>
        String(path).includes('offset=20'),
      ),
    ).toHaveLength(2);
  });
});
