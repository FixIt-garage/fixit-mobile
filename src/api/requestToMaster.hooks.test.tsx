import type { ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { loadRequestDraft, saveRequestDraft } from '../requestDraft';
import { createIssue } from './issues';
import { useSendRequestToMaster } from './requestToMaster';

jest.mock('./issues', () => ({
  ...jest.requireActual('./issues'),
  createIssue: jest.fn(),
}));

jest.mock('../auth/AuthProvider', () => ({
  useAuth: () => ({ state: { status: 'signedIn', user: { id: 7 } } }),
}));

const mockCreateIssue = jest.mocked(createIssue);
const homeDraft = { city: 'Львів', categoryId: '4', description: 'Пральна машина не зливає воду' };
const searchDraft = { categoryId: 4, description: 'Пральна машина не зливає воду' };

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('useSendRequestToMaster', () => {
  beforeEach(() => {
    mockCreateIssue.mockReset();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('removes the home draft once the request is created', async () => {
    await saveRequestDraft(7, homeDraft);
    mockCreateIssue.mockResolvedValueOnce({ id: 501, title: 'Пральна машина' } as never);
    const { result } = await renderHook(() => useSendRequestToMaster(12), { wrapper });

    await act(async () => {
      await result.current.mutateAsync(searchDraft);
    });

    await waitFor(async () => expect(await loadRequestDraft(7)).toBeNull());
  });

  it('keeps the home draft when sending fails', async () => {
    await saveRequestDraft(7, homeDraft);
    mockCreateIssue.mockRejectedValueOnce(new TypeError('Network request failed'));
    const { result } = await renderHook(() => useSendRequestToMaster(12), { wrapper });

    await act(async () => {
      await result.current.mutateAsync(searchDraft).catch(() => undefined);
    });

    expect(await loadRequestDraft(7)).toEqual(homeDraft);
  });

  it('opens the request only after the draft is really removed', async () => {
    await saveRequestDraft(7, homeDraft);
    mockCreateIssue.mockResolvedValueOnce({ id: 501, title: 'Пральна машина' } as never);
    const removeItem = AsyncStorage.removeItem;
    let finishRemoving = () => {};
    jest.spyOn(AsyncStorage, 'removeItem').mockImplementationOnce(
      (key) =>
        new Promise<void>((resolve) => {
          finishRemoving = () => void removeItem(key).then(() => resolve());
        }),
    );
    const openRequest = jest.fn();
    const { result } = await renderHook(() => useSendRequestToMaster(12), { wrapper });

    await act(async () => {
      result.current.mutate(searchDraft, { onSuccess: openRequest });
    });
    await waitFor(() => expect(AsyncStorage.removeItem).toHaveBeenCalled());
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    // Видалення ще триває: екран заявки не відкриваємо
    expect(openRequest).not.toHaveBeenCalled();

    await act(async () => {
      finishRemoving();
    });
    await waitFor(() => expect(openRequest).toHaveBeenCalled());
    expect(await loadRequestDraft(7)).toBeNull();
  });

  it('still opens the created request if the phone storage fails', async () => {
    await saveRequestDraft(7, homeDraft);
    mockCreateIssue.mockResolvedValueOnce({ id: 501, title: 'Пральна машина' } as never);
    jest.spyOn(AsyncStorage, 'removeItem').mockRejectedValueOnce(new Error('disk full'));
    const openRequest = jest.fn();
    const { result } = await renderHook(() => useSendRequestToMaster(12), { wrapper });

    await act(async () => {
      result.current.mutate(searchDraft, { onSuccess: openRequest });
    });

    await waitFor(() => expect(openRequest).toHaveBeenCalled());
    expect(result.current.isError).toBe(false);
  });
});
