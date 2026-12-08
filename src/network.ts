import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { onlineManager, type QueryClient } from '@tanstack/react-query';

/**
 * Немає з'єднання: телефон не підключений до мережі або мережа є, але інтернет недоступний.
 * `isInternetReachable` спочатку `null` (ще не перевірено) — тоді вважаємо, що інтернет є.
 */
export function isOffline(
  state: Pick<NetInfoState, 'isConnected' | 'isInternetReachable'>,
) {
  return state.isConnected === false || state.isInternetReachable === false;
}

// Одна перевірка мережі на всіх: на повернення з фону підписані і onlineManager,
// і офлайн-екран, тож не робимо двох однакових запитів до системи одночасно.
let pendingRefresh: Promise<NetInfoState> | null = null;

function refreshNetworkState() {
  pendingRefresh ??= NetInfo.refresh().finally(() => {
    pendingRefresh = null;
  });
  return pendingRefresh;
}

/**
 * Підписка на стан мережі: події NetInfo плюс свіжа перевірка, коли застосунок
 * повертається з фону. На iOS NetInfo може не надіслати подію, якщо телефон
 * перемкнувся на іншу Wi‑Fi, поки застосунок був у фоні, і тоді офлайн-екран
 * лишився б висіти до ручного «Спробувати ще раз».
 */
export function subscribeToNetwork(listener: (state: NetInfoState) => void) {
  let subscribed = true;
  const unsubscribeNetInfo = NetInfo.addEventListener(listener);
  const appState = AppState.addEventListener('change', (status) => {
    if (status !== 'active') return;
    refreshNetworkState()
      .then((state) => {
        if (subscribed) listener(state);
      })
      .catch(() => {
        // Не вдалося перевірити — лишаємо попередній стан, кнопка Retry працює як і раніше
      });
  });

  return () => {
    subscribed = false;
    unsubscribeNetInfo();
    appState.remove();
  };
}

/**
 * Передає TanStack Query стан мережі з NetInfo: без інтернету запити стають на паузу,
 * а коли з'єднання повертається — автоматично продовжуються.
 */
export function connectQueryOnlineManager() {
  onlineManager.setEventListener((setOnline) =>
    subscribeToNetwork((state) => setOnline(!isOffline(state))),
  );
}

/** `true`, поки немає з'єднання. Оновлюється, щойно змінюється стан мережі або застосунок повертається з фону. */
export function useIsOffline() {
  const [offline, setOffline] = useState(false);

  useEffect(
    () => subscribeToNetwork((state) => setOffline(isOffline(state))),
    [],
  );

  return offline;
}

/**
 * Кнопка «Спробувати ще раз»: ще раз перевіряє мережу і, якщо інтернет є,
 * повторює запити, що впали або стояли на паузі. Повертає `true`, якщо з'єднання є.
 */
export async function retryConnection(client: QueryClient) {
  const state = await NetInfo.refresh();

  if (isOffline(state)) {
    return false;
  }

  onlineManager.setOnline(true);
  await client.refetchQueries({
    type: 'active',
    predicate: (query) =>
      query.state.status === 'error' || query.state.fetchStatus === 'paused',
  });

  return true;
}
