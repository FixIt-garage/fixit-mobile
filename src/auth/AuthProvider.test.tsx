import { Pressable, Text } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { onlineManager } from '@tanstack/react-query';
import * as client from '../../api/client';
import * as api from './api';
import * as session from './session';
import { AuthProvider, useAuth } from './AuthProvider';

jest.mock('../../api/client', () => ({ setOnSessionExpired: jest.fn() }));
jest.mock('./api', () => ({
  login: jest.fn(),
  register: jest.fn(),
  fetchCurrentUser: jest.fn(),
  logout: jest.fn(),
}));
jest.mock('./session', () => ({ hasStoredAccessToken: jest.fn() }));

const mockedApi = jest.mocked(api);
const mockedSession = jest.mocked(session);
const setOnSessionExpired = jest.mocked(client.setOnSessionExpired);

const master: api.User = {
  id: 1,
  email: 'a@b.ua',
  firstName: 'Анна',
  lastName: 'Шеремета',
  phone: null,
  address: null,
  role: 'master',
  isActive: true,
};

function Probe() {
  const { state, signIn, signOut, retryRestore } = useAuth();
  return (
    <>
      <Text>{state.status === 'signedIn' ? `signedIn:${state.user.role}` : state.status}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="sign in"
        onPress={() => void signIn('a@b.ua', 'password1')}
      />
      <Pressable accessibilityRole="button" accessibilityLabel="sign out" onPress={() => void signOut()} />
      <Pressable accessibilityRole="button" accessibilityLabel="retry" onPress={() => void retryRestore()} />
    </>
  );
}

function renderProbe() {
  return render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );
}

describe('AuthProvider', () => {
  beforeEach(() => jest.clearAllMocks());

  it('restores a stored session with the user role', async () => {
    mockedSession.hasStoredAccessToken.mockResolvedValue(true);
    mockedApi.fetchCurrentUser.mockResolvedValue(master);

    await renderProbe();
    expect(await screen.findByText('signedIn:master')).toBeTruthy();
  });

  it('is signed out without a stored token', async () => {
    mockedSession.hasStoredAccessToken.mockResolvedValue(false);

    await renderProbe();
    expect(await screen.findByText('signedOut')).toBeTruthy();
  });

  it('signs in and loads the user', async () => {
    mockedSession.hasStoredAccessToken.mockResolvedValue(false);
    mockedApi.login.mockResolvedValue();
    mockedApi.fetchCurrentUser.mockResolvedValue(master);

    await renderProbe();
    await screen.findByText('signedOut');
    await fireEvent.press(screen.getByRole('button', { name: 'sign in' }));

    expect(await screen.findByText('signedIn:master')).toBeTruthy();
    expect(mockedApi.login).toHaveBeenCalledWith('a@b.ua', 'password1');
  });

  it('signs out when the API client reports an expired session', async () => {
    mockedSession.hasStoredAccessToken.mockResolvedValue(true);
    mockedApi.fetchCurrentUser.mockResolvedValue(master);

    await renderProbe();
    await screen.findByText('signedIn:master');

    const handler = setOnSessionExpired.mock.calls.find(([fn]) => fn)?.[0];
    await act(async () => handler?.());

    expect(await screen.findByText('signedOut')).toBeTruthy();
  });

  describe('starting without internet', () => {
    afterEach(() => onlineManager.setOnline(true));

    it('keeps the session instead of signing out when the server is unreachable', async () => {
      mockedSession.hasStoredAccessToken.mockResolvedValue(true);
      mockedApi.fetchCurrentUser.mockRejectedValue(new TypeError('Network request failed'));

      await renderProbe();

      expect(await screen.findByText('offline')).toBeTruthy();
      expect(screen.queryByText('signedOut')).toBeNull();
    });

    it('still signs out when the server rejects the session', async () => {
      mockedSession.hasStoredAccessToken.mockResolvedValue(true);
      mockedApi.fetchCurrentUser.mockRejectedValue(
        Object.assign(new Error('API request failed: 401'), { status: 401 }),
      );

      await renderProbe();

      expect(await screen.findByText('signedOut')).toBeTruthy();
    });

    it('restores the same account when the internet comes back', async () => {
      mockedSession.hasStoredAccessToken.mockResolvedValue(true);
      mockedApi.fetchCurrentUser
        .mockRejectedValueOnce(new TypeError('Network request failed'))
        .mockResolvedValue(master);
      onlineManager.setOnline(false);

      await renderProbe();
      await screen.findByText('offline');

      await act(async () => onlineManager.setOnline(true));

      expect(await screen.findByText('signedIn:master')).toBeTruthy();
      expect(mockedApi.login).not.toHaveBeenCalled();
    });

    it('ignores a late failure of a manual retry once the connection already restored the session', async () => {
      let failManualRetry: (error: unknown) => void = () => undefined;
      mockedSession.hasStoredAccessToken.mockResolvedValue(true);
      mockedApi.fetchCurrentUser
        .mockRejectedValueOnce(new TypeError('Network request failed'))
        .mockImplementationOnce(
          () =>
            new Promise((_resolve, reject) => {
              failManualRetry = reject;
            }),
        )
        .mockResolvedValue(master);
      onlineManager.setOnline(false);

      await renderProbe();
      await screen.findByText('offline');

      // 1. Людина натиснула «Спробувати ще раз» — запит ще йде
      await fireEvent.press(screen.getByRole('button', { name: 'retry' }));
      // 2. Мережа повернулась — автоматична спроба відновлює вхід
      await act(async () => onlineManager.setOnline(true));
      expect(await screen.findByText('signedIn:master')).toBeTruthy();

      // 3. Ручна спроба нарешті закінчилась помилкою — офлайн-екран не повертається
      await act(async () => failManualRetry(new TypeError('Network request failed')));
      expect(screen.getByText('signedIn:master')).toBeTruthy();
      expect(screen.queryByText('offline')).toBeNull();
    });

    it('retries on demand', async () => {
      mockedSession.hasStoredAccessToken.mockResolvedValue(true);
      mockedApi.fetchCurrentUser
        .mockRejectedValueOnce(new TypeError('Network request failed'))
        .mockResolvedValue(master);
      // Мережа «зникла», тож автоматичної спроби немає — лише кнопка
      onlineManager.setOnline(false);

      await renderProbe();
      await screen.findByText('offline');

      await fireEvent.press(screen.getByRole('button', { name: 'retry' }));

      expect(await screen.findByText('signedIn:master')).toBeTruthy();
    });

    it('restores without a tap when the network came back while the first request was still running', async () => {
      let failFirstRequest: (error: unknown) => void = () => undefined;
      mockedSession.hasStoredAccessToken.mockResolvedValue(true);
      mockedApi.fetchCurrentUser
        .mockImplementationOnce(
          () =>
            new Promise((_resolve, reject) => {
              failFirstRequest = reject;
            }),
        )
        .mockResolvedValue(master);
      onlineManager.setOnline(false);

      await renderProbe();
      // 1. Перший запит ще йде, а мережа вже повернулась (підписки на мережу ще немає)
      await act(async () => onlineManager.setOnline(true));
      // 2. Перший запит нарешті падає з мережевою помилкою
      await act(async () => failFirstRequest(new TypeError('Network request failed')));

      // 3. Застосунок сам бачить, що мережа є, і відновлює вхід — без кнопки
      expect(await screen.findByText('signedIn:master')).toBeTruthy();
      expect(mockedApi.fetchCurrentUser).toHaveBeenCalledTimes(2);
    });

    it('does not loop when the server keeps answering 503 while online', async () => {
      mockedSession.hasStoredAccessToken.mockResolvedValue(true);
      mockedApi.fetchCurrentUser.mockRejectedValue(
        Object.assign(new Error('API request failed: 503'), { status: 503 }),
      );

      await renderProbe();
      await screen.findByText('offline');
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 50));
      });

      // Початковий запит + одна автоматична спроба, далі — чекаємо мережу або кнопку
      expect(mockedApi.fetchCurrentUser).toHaveBeenCalledTimes(2);
      expect(screen.getByText('offline')).toBeTruthy();
    });
  });
});