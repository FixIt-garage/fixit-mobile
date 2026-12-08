import AsyncStorage from '@react-native-async-storage/async-storage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';

import { createIssue } from '../src/api/issues';
import { loadRequestDraft, saveRequestDraft } from '../src/requestDraft';
import { MOCK_SERVICE_CENTER } from '../src/api/serviceCenters';
import CreateServiceCenterRequestScreen from './CreateServiceCenterRequestScreen';

jest.mock('../src/api/serviceCenters', () => {
  const actual = jest.requireActual('../src/api/serviceCenters');

  return {
    ...actual,
    useServiceCenter: () => ({
      data: actual.MOCK_SERVICE_CENTER,
      isPending: false,
      isError: false,
      refetch: jest.fn(),
    }),
  };
});

jest.mock('../src/api/issues', () => ({
  ...jest.requireActual('../src/api/issues'),
  createIssue: jest.fn(),
}));

jest.mock('../src/auth/AuthProvider', () => ({
  useAuth: () => ({ state: { status: 'signedIn', user: { id: 7 } } }),
}));

const mockCreateIssue = jest.mocked(createIssue);

const navigation = {
  replace: jest.fn(),
  goBack: jest.fn(),
};

const route = {
  key: 'CreateServiceCenterRequest',
  name: 'CreateServiceCenterRequest',
  params: {
    serviceCenterId: 1182,
    description: undefined as string | undefined,
  },
};

async function renderScreen() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false },
    },
  });

  await render(
    <QueryClientProvider client={queryClient}>
      <CreateServiceCenterRequestScreen
        navigation={navigation as never}
        route={route as never}
      />
    </QueryClientProvider>,
  );
}

async function fillForm() {
  await fireEvent.press(screen.getByText('Смартфони'));

  await fireEvent.changeText(
    screen.getByLabelText('Назва проблеми'),
    'Ремонт смартфона',
  );

  await fireEvent.changeText(
    screen.getByLabelText('Опис проблеми'),
    'Розбитий екран',
  );
}

describe('CreateServiceCenterRequestScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCreateIssue.mockReset();
  });

  it('renders the form and keeps submit disabled initially', async () => {
    await renderScreen();

    expect(screen.getByText('Опишіть проблему')).toBeTruthy();
    expect(
      screen.getByText(/Заявка буде надіслана до сервісного центру/),
    ).toBeTruthy();
    expect(screen.getByLabelText('Назва проблеми')).toBeTruthy();
    expect(screen.getByLabelText('Опис проблеми')).toBeTruthy();

    expect(
      screen.getByRole('button', { name: 'Надіслати заявку' }).props
        .accessibilityState.disabled,
    ).toBe(true);
  });

  it('prefills the problem description from navigation params', async () => {
    route.params.description = 'Потрібно відремонтувати розбитий екран';

    await renderScreen();

    expect(screen.getByLabelText('Опис проблеми').props.value).toBe(
      'Потрібно відремонтувати розбитий екран',
    );
  });

  it('creates an issue with the selected category and service center', async () => {
    mockCreateIssue.mockResolvedValueOnce({
      id: 501,
      title: 'Ремонт смартфона',
    } as never);

    await renderScreen();
    await fillForm();

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Надіслати заявку' }).props
          .accessibilityState.disabled,
      ).toBe(false);
    });

    await fireEvent.press(
      screen.getByRole('button', { name: 'Надіслати заявку' }),
    );

    await waitFor(() => {
      expect(mockCreateIssue).toHaveBeenCalledTimes(1);
      expect(mockCreateIssue.mock.calls[0][0]).toEqual({
        title: 'Ремонт смартфона',
        description: 'Розбитий екран',
        category_id: MOCK_SERVICE_CENTER.categories[0].id,
        assignee_company_id: MOCK_SERVICE_CENTER.id,
      });
    });

    await waitFor(() => {
      expect(navigation.replace).toHaveBeenCalledWith('RequestDetails', {
        issueId: 501,
        title: 'Ремонт смартфона',
      });
    });
  });

  it('shows an error when issue creation fails', async () => {
    mockCreateIssue.mockRejectedValueOnce(new Error('Network error'));

    await renderScreen();
    await fillForm();

    await fireEvent.press(
      screen.getByRole('button', { name: 'Надіслати заявку' }),
    );

    expect(
      await screen.findByText(
        "Не вдалося надіслати заявку. Перевірте з'єднання та спробуйте ще раз.",
      ),
    ).toBeTruthy();

    expect(navigation.replace).not.toHaveBeenCalled();
  });

  describe('request draft from the home screen', () => {
    const homeDraft = { city: 'Львів', categoryId: '3', description: 'Розбитий екран' };

    async function submit() {
      await renderScreen();
      await fillForm();
      await waitFor(() =>
        expect(
          screen.getByRole('button', { name: 'Надіслати заявку' }).props
            .accessibilityState.disabled,
        ).toBe(false),
      );
      await fireEvent.press(screen.getByRole('button', { name: 'Надіслати заявку' }));
    }

    it('removes the draft once the request is created', async () => {
      await saveRequestDraft(7, homeDraft);
      mockCreateIssue.mockResolvedValueOnce({ id: 501, title: 'Ремонт смартфона' } as never);

      await submit();

      await waitFor(() => expect(navigation.replace).toHaveBeenCalled());
      await waitFor(async () => expect(await loadRequestDraft(7)).toBeNull());
    });

    it('keeps the draft when sending fails', async () => {
      await saveRequestDraft(7, homeDraft);
      mockCreateIssue.mockRejectedValueOnce(new TypeError('Network request failed'));

      await submit();

      expect(await screen.findByText(/Не вдалося надіслати заявку/)).toBeTruthy();
      expect(await loadRequestDraft(7)).toEqual(homeDraft);
    });
  
    it('opens the request only after the draft is really removed', async () => {
      await saveRequestDraft(7, homeDraft);
      mockCreateIssue.mockResolvedValueOnce({ id: 501, title: 'Ремонт смартфона' } as never);
      const removeItem = AsyncStorage.removeItem;
      let finishRemoving = () => {};
      const spy = jest.spyOn(AsyncStorage, 'removeItem').mockImplementationOnce(
        (key) =>
          new Promise<void>((resolve) => {
            finishRemoving = () => void removeItem(key).then(() => resolve());
          }),
      );

      await submit();
      await waitFor(() => expect(spy).toHaveBeenCalled());
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
      // Видалення ще триває: деталі заявки не відкриваємо
      expect(navigation.replace).not.toHaveBeenCalled();

      await act(async () => {
        finishRemoving();
      });
      await waitFor(() => expect(navigation.replace).toHaveBeenCalled());
      expect(await loadRequestDraft(7)).toBeNull();
      spy.mockRestore();
    });

    it('does not show a send error when only the phone storage fails', async () => {
      await saveRequestDraft(7, homeDraft);
      mockCreateIssue.mockResolvedValueOnce({ id: 501, title: 'Ремонт смартфона' } as never);
      const spy = jest
        .spyOn(AsyncStorage, 'removeItem')
        .mockRejectedValueOnce(new Error('disk full'));

      await submit();

      await waitFor(() => expect(navigation.replace).toHaveBeenCalled());
      expect(screen.queryByText(/Не вдалося надіслати заявку/)).toBeNull();
      spy.mockRestore();
    });
  });
});
