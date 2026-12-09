import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import * as client from '../../api/client';
import {
  MOCK_MASTER_REQUESTS,
  fetchAcceptedRequests,
  incomingRequestsKey,
  respondToRequest,
  toMasterRequest,
  useFailedDecisionIds,
  useIncomingRequests,
  usePendingDecisionIds,
  useRespondToRequest,
  visibleRequests,
  type MasterRequest,
} from './masterRequests';
import {
  MOCK_ISSUES,
  MOCK_ISSUE_DETAILS,
  startIssue,
  completeIssue,
} from './issues';
import { isMockMode, setMockMode } from './mock';

jest.mock('../../api/client', () => ({
  ...jest.requireActual('../../api/client'),
  apiGet: jest.fn(),
  apiRequest: jest.fn(),
}));

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      store.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key: string) => {
      store.delete(key);
    }),
  };
});

const apiGet = jest.mocked(client.apiGet);
const apiRequest = jest.mocked(client.apiRequest);

function setup() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, wrapper };
}

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function cachedIds(queryClient: QueryClient) {
  return queryClient
    .getQueryData<MasterRequest[]>(incomingRequestsKey(1))
    ?.map((request) => request.id);
}

const TEST_INCOMING_REQUESTS: MasterRequest[] = MOCK_MASTER_REQUESTS.map(
  (request, index) => ({
    ...request,
    id: 41 + index,
  }),
);

describe('toMasterRequest', () => {
  it('maps the backend fields and tolerates a missing category', () => {
    expect(
      toMasterRequest({
        id: 5,
        title: 'Тече кран',
        status: 'sent',
        client_first_name: 'Ірина',
        district: null,
        time_ago: '5 хв тому',
        created_at: '2026-11-27T10:00:00Z',
      }),
    ).toEqual({
      id: 5,
      title: 'Тече кран',
      status: 'sent',
      clientFirstName: 'Ірина',
      district: null,
      timeAgo: '5 хв тому',
      createdAt: new Date('2026-11-27T10:00:00Z'),
      categoryId: null,
    });
  });
});

describe('accepted requests mock lifecycle', () => {
  it('moves a request from accepted to in progress and removes it after completion', async () => {
    const request = MOCK_MASTER_REQUESTS.find((item) => item.id === 3)!;
    const issue = MOCK_ISSUES.find((item) => item.id === 3)!;
    const detail = MOCK_ISSUE_DETAILS[3];

    const originalRequestStatus = request.status;
    const originalIssueStatus = issue.status;
    const originalIssueUpdatedAt = issue.updated_at;
    const originalDetailStatus = detail.status;
    const originalDetailUpdatedAt = detail.updated_at;
    const originalTimeline = [...detail.timeline];
    const originalMockMode = isMockMode();

    setMockMode(true);

    try {
      await respondToRequest(3, 'accept');

      let accepted = await fetchAcceptedRequests();
      expect(accepted.map((item) => [item.id, item.status])).toContainEqual([
        3,
        'accepted',
      ]);

      await startIssue(3);

      accepted = await fetchAcceptedRequests();
      expect(accepted.map((item) => [item.id, item.status])).toContainEqual([
        3,
        'in_progress',
      ]);

      await completeIssue(3);

      accepted = await fetchAcceptedRequests();
      expect(accepted.some((item) => item.id === 3)).toBe(false);
    } finally {
      request.status = originalRequestStatus;
      issue.status = originalIssueStatus;
      issue.updated_at = originalIssueUpdatedAt;
      detail.status = originalDetailStatus;
      detail.updated_at = originalDetailUpdatedAt;
      detail.timeline = originalTimeline;
      setMockMode(originalMockMode);
    }
  });
});

describe('fetchAcceptedRequests API', () => {
  it('fetches one list and keeps accepted and in-progress requests', async () => {
    const originalMockMode = isMockMode();
    setMockMode(false);
    apiGet.mockReset();

    apiGet.mockResolvedValueOnce([
      {
        id: 1,
        title: 'Прийнята заявка',
        status: 'accepted',
        client_first_name: 'Ірина',
        district: 'Сихів',
        time_ago: '10 хв тому',
        created_at: '2026-11-27T10:00:00Z',
      },
      {
        id: 2,
        title: 'Заявка в роботі',
        status: 'in_progress',
        client_first_name: 'Олег',
        district: 'Центр',
        time_ago: '5 хв тому',
        created_at: '2026-11-27T11:00:00Z',
      },
      {
        id: 3,
        title: 'Нова заявка',
        status: 'sent',
        client_first_name: 'Марія',
        district: 'Личаків',
        time_ago: '2 хв тому',
        created_at: '2026-11-27T12:00:00Z',
      },
      {
        id: 4,
        title: 'Завершена заявка',
        status: 'done',
        client_first_name: 'Петро',
        district: 'Франківський',
        time_ago: '1 хв тому',
        created_at: '2026-11-27T13:00:00Z',
      },
    ] as never);

    try {
      const requests = await fetchAcceptedRequests();

      expect(apiGet).toHaveBeenCalledTimes(1);
      expect(apiGet).toHaveBeenCalledWith('/masters/me/requests');
      expect(requests.map((request) => [request.id, request.status])).toEqual([
        [2, 'in_progress'],
        [1, 'accepted'],
      ]);
    } finally {
      setMockMode(originalMockMode);
      apiGet.mockReset();
    }
  });
});

describe('useRespondToRequest', () => {
  beforeEach(() => {
    apiGet.mockReset();
    apiRequest.mockReset();
    client.invalidateAuthSession();
  });

  it('keys the inbox by account', () => {
    expect(incomingRequestsKey(1)).not.toEqual(incomingRequestsKey(2));
  });

  it('removes the request at once and posts the decision', async () => {
    const { queryClient, wrapper } = setup();
    queryClient.setQueryData(incomingRequestsKey(1), TEST_INCOMING_REQUESTS);
    const request = deferred<unknown>();
    apiRequest.mockReturnValueOnce(request.promise as never);

    const { result } = await renderHook(() => useRespondToRequest(1), {
      wrapper,
    });
    await act(async () => {
      result.current.mutate({ issueId: 41, decision: 'accept' });
    });

    await waitFor(() => expect(cachedIds(queryClient)).toEqual([42]));
    expect(apiRequest).toHaveBeenCalledWith('/issues/41/accept', {
      method: 'POST',
    });

    await act(async () => {
      request.resolve({});
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(cachedIds(queryClient)).toEqual([42]);
  });

  it('puts the request back in its place when the server fails', async () => {
    const { queryClient, wrapper } = setup();
    queryClient.setQueryData(incomingRequestsKey(1), TEST_INCOMING_REQUESTS);
    apiRequest.mockRejectedValueOnce(new Error('offline'));

    const { result } = await renderHook(() => useRespondToRequest(1), {
      wrapper,
    });
    await act(async () => {
      result.current.mutate({ issueId: 41, decision: 'decline' });
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(apiRequest).toHaveBeenCalledWith('/issues/41/decline', {
      method: 'POST',
    });
    expect(cachedIds(queryClient)).toEqual([42, 41]);
  });
});

describe('requests with a decision in flight', () => {
  beforeEach(() => {
    apiGet.mockReset();
    apiRequest.mockReset();
    client.invalidateAuthSession();
  });

  it('hides only the pending requests', () => {
    expect(
      visibleRequests(TEST_INCOMING_REQUESTS, []).map((request) => request.id),
    ).toEqual([41, 42]);
    expect(
      visibleRequests(TEST_INCOMING_REQUESTS, [42]).map(
        (request) => request.id,
      ),
    ).toEqual([41]);
  });

  it('does not bring a request back while its decision is still being sent', async () => {
    const { queryClient, wrapper } = setup();
    const key = incomingRequestsKey(1);
    queryClient.setQueryData(key, TEST_INCOMING_REQUESTS);
    const first = deferred<unknown>();
    const second = deferred<unknown>();
    apiRequest
      .mockReturnValueOnce(first.promise as never)
      .mockReturnValueOnce(second.promise as never);

    apiGet.mockReturnValue(new Promise(() => {}) as never);

    const { result } = await renderHook(
      () => ({
        requests: useIncomingRequests(1),
        respond: useRespondToRequest(1),
        pending: usePendingDecisionIds(1),
      }),
      { wrapper },
    );

    await act(async () => {
      result.current.respond.mutate({ issueId: 41, decision: 'accept' });
    });
    await act(async () => {
      result.current.respond.mutate({ issueId: 42, decision: 'decline' });
    });
    await waitFor(() =>
      expect(result.current.pending.sort()).toEqual([41, 42]),
    );

    await act(async () => {
      first.resolve({});
    });
    await waitFor(() => expect(result.current.pending).toEqual([42]));

    await act(async () => {
      queryClient.setQueryData(key, [TEST_INCOMING_REQUESTS[1]]);
    });

    const shown = visibleRequests(
      queryClient.getQueryData<MasterRequest[]>(key) ?? [],
      result.current.pending,
    );
    expect(shown).toEqual([]);

    await act(async () => {
      second.resolve({});
    });
    await waitFor(() => expect(result.current.pending).toEqual([]));

    expect(apiGet).toHaveBeenCalled();
    expect(result.current.requests.isFetching).toBe(true);
    expect(
      visibleRequests(
        queryClient.getQueryData<MasterRequest[]>(key) ?? [],
        result.current.pending,
      ),
    ).toEqual([]);
  });

  it('keeps the failed request with its own error when another decision succeeds', async () => {
    const { queryClient, wrapper } = setup();
    const key = incomingRequestsKey(1);
    queryClient.setQueryData(key, TEST_INCOMING_REQUESTS);
    let rejectFirst: (error: unknown) => void = () => {};
    const first = new Promise((_resolve, reject) => {
      rejectFirst = reject;
    });
    const second = deferred<unknown>();
    apiRequest
      .mockReturnValueOnce(first as never)
      .mockReturnValueOnce(second.promise as never);

    const { result } = await renderHook(
      () => ({
        respond: useRespondToRequest(1),
        pending: usePendingDecisionIds(1),
        failed: useFailedDecisionIds(1),
      }),
      { wrapper },
    );

    await act(async () => {
      result.current.respond.mutate({ issueId: 41, decision: 'accept' });
    });
    await act(async () => {
      result.current.respond.mutate({ issueId: 42, decision: 'decline' });
    });

    await act(async () => {
      second.resolve({});
    });
    await waitFor(() => expect(result.current.pending).toEqual([41]));

    await act(async () => {
      rejectFirst(new Error('500'));
    });
    await waitFor(() => expect(result.current.failed).toEqual([41]));

    expect(result.current.pending).toEqual([]);
    expect(
      visibleRequests(
        queryClient.getQueryData<MasterRequest[]>(key) ?? [],
        result.current.pending,
      ).map((request) => request.id),
    ).toEqual([41]);
  });
});
