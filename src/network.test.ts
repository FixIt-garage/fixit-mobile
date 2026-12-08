import NetInfo from '@react-native-community/netinfo';
import {
  QueryClient,
  QueryObserver,
  onlineManager,
} from '@tanstack/react-query';
import { AppState, type AppStateStatus } from 'react-native';
import {
  connectQueryOnlineManager,
  isOffline,
  retryConnection,
  subscribeToNetwork,
} from './network';

const refresh = NetInfo.refresh as jest.Mock;

const online = { isConnected: true, isInternetReachable: true };
const offline = { isConnected: false, isInternetReachable: false };

describe('isOffline', () => {
  it('is offline without a network or without internet', () => {
    expect(isOffline({ isConnected: false, isInternetReachable: null })).toBe(
      true,
    );
    expect(isOffline({ isConnected: true, isInternetReachable: false })).toBe(
      true,
    );
  });

  it('is online while internet reachability is still unknown', () => {
    expect(isOffline({ isConnected: true, isInternetReachable: null })).toBe(
      false,
    );
    expect(isOffline({ isConnected: null, isInternetReachable: null })).toBe(
      false,
    );
    expect(isOffline(online)).toBe(false);
  });
});

describe('retryConnection', () => {
  let client: QueryClient;

  beforeEach(() => {
    client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  });

  afterEach(() => {
    client.clear();
    onlineManager.setOnline(true);
  });

  it('refetches failed queries when the internet is back', async () => {
    const queryFn = jest
      .fn()
      .mockRejectedValueOnce(new Error('Network request failed'))
      .mockResolvedValue(['Сантехніка']);

    // Спостерігач робить запит «активним», як на відкритому екрані
    const observer = new QueryObserver(client, {
      queryKey: ['categories'],
      queryFn,
    });
    const unsubscribe = observer.subscribe(() => undefined);
    await waitFor(
      () => client.getQueryState(['categories'])?.status === 'error',
    );

    refresh.mockResolvedValueOnce(online);
    await expect(retryConnection(client)).resolves.toBe(true);

    expect(queryFn).toHaveBeenCalledTimes(2);
    expect(client.getQueryData(['categories'])).toEqual(['Сантехніка']);
    unsubscribe();
  });

  it('does not refetch while still offline', async () => {
    const refetch = jest.spyOn(client, 'refetchQueries');
    refresh.mockResolvedValueOnce(offline);

    await expect(retryConnection(client)).resolves.toBe(false);
    expect(refetch).not.toHaveBeenCalled();
  });
});

async function waitFor(condition: () => boolean) {
  for (let i = 0; i < 50; i += 1) {
    if (condition()) return;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error('condition was not met');
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('returning from the background', () => {
  let emitAppState: (status: AppStateStatus) => void;
  const removeAppStateListener = jest.fn();

  beforeEach(() => {
    refresh.mockReset();
    removeAppStateListener.mockReset();
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, handler) => {
      emitAppState = handler as (status: AppStateStatus) => void;
      return { remove: removeAppStateListener } as never;
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    onlineManager.setOnline(true);
  });

  it('checks the network again when the app becomes active', async () => {
    refresh.mockResolvedValue(online);
    const listener = jest.fn();
    const unsubscribe = subscribeToNetwork(listener);

    emitAppState('background');
    expect(refresh).not.toHaveBeenCalled();

    emitAppState('active');
    await flush();
    expect(listener).toHaveBeenCalledWith(online);

    unsubscribe();
    expect(removeAppStateListener).toHaveBeenCalled();
  });

  it('ignores a check that finishes after unsubscribing', async () => {
    let finish: (state: typeof online) => void = () => undefined;
    refresh.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const listener = jest.fn();
    const unsubscribe = subscribeToNetwork(listener);

    emitAppState('active');
    unsubscribe();
    finish(online);
    await flush();

    expect(listener).not.toHaveBeenCalled();
  });

  it('puts React Query back online without a NetInfo event', async () => {
    refresh.mockResolvedValue(online);
    connectQueryOnlineManager();
    onlineManager.setOnline(false);

    emitAppState('active');
    await flush();

    expect(onlineManager.isOnline()).toBe(true);
  });
});
