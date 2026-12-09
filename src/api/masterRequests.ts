import {
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { apiGet, apiRequest, getAuthSessionGeneration } from '../../api/client';
import type { BackendIssueStatus } from '../../components/StatusChip';
import { withMock } from './mock';
import { MOCK_ISSUES, MOCK_ISSUE_DETAILS } from './issues';

type MasterRequestResponse = {
  id: number;
  title: string;
  status: BackendIssueStatus;
  client_first_name: string;
  district: string | null;
  time_ago: string;
  created_at: string;
  category_id?: number | null;
};

export type MasterRequest = {
  id: number;
  title: string;
  status: BackendIssueStatus;
  clientFirstName: string;
  district: string | null;
  timeAgo: string;
  createdAt: Date;
  categoryId: number | null;
};

export type RequestDecision = 'accept' | 'decline';

export function toMasterRequest(
  response: MasterRequestResponse,
): MasterRequest {
  return {
    id: response.id,
    title: response.title,
    status: response.status,
    clientFirstName: response.client_first_name,
    district: response.district,
    timeAgo: response.time_ago,
    createdAt: new Date(response.created_at),
    categoryId: response.category_id ?? null,
  };
}

export const MOCK_MASTER_REQUESTS: MasterRequest[] = [
  {
    id: 3,
    title: 'Тече змішувач у ванній',
    status: 'sent',
    clientFirstName: 'Олександр',
    district: 'Сихів',
    timeAgo: '10 хв тому',
    createdAt: new Date('2026-10-23T10:00:00Z'),
    categoryId: 3,
  },
  {
    id: 4,
    title: 'Розбитий екран iPhone 13',
    status: 'sent',
    clientFirstName: 'Марія',
    district: 'Центр',
    timeAgo: '1 год тому',
    createdAt: new Date('2026-11-14T10:00:00Z'),
    categoryId: 2,
  },
];

export function incomingRequestsKey(userId: number | undefined) {
  return ['masters', 'me', 'requests', 'sent', userId] as const;
}

export function sortNewestFirst(requests: MasterRequest[]): MasterRequest[] {
  return [...requests].sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id - a.id,
  );
}

export function fetchIncomingRequests(): Promise<MasterRequest[]> {
  return withMock(
    async () =>
      (
        await apiGet<MasterRequestResponse[]>(
          '/masters/me/requests?status=sent',
        )
      ).map(toMasterRequest),
    () => MOCK_MASTER_REQUESTS.filter((request) => request.status === 'sent'),
  );
}

export function acceptedRequestsKey(userId: number | undefined) {
  return ['masters', 'me', 'requests', 'accepted', userId] as const;
}

export function fetchAcceptedRequests(): Promise<MasterRequest[]> {
  return withMock(
    async () => {
      const [accepted, inProgress] = await Promise.all([
        apiGet<MasterRequestResponse[]>('/masters/me/requests?status=accepted'),
        apiGet<MasterRequestResponse[]>(
          '/masters/me/requests?status=in_progress',
        ),
      ]);

      return [...accepted, ...inProgress]
        .map(toMasterRequest)
        .sort(
          (a, b) =>
            b.createdAt.getTime() - a.createdAt.getTime() || b.id - a.id,
        );
    },
    () =>
      sortNewestFirst(
        MOCK_MASTER_REQUESTS.flatMap((request) => {
          const issue = MOCK_ISSUES.find((item) => item.id === request.id);

          if (
            !issue ||
            (issue.status !== 'accepted' && issue.status !== 'in_progress')
          ) {
            return [];
          }

          return [{ ...request, status: issue.status }];
        }),
      ),
  );
}

export function useAcceptedRequests(userId: number | undefined) {
  return useQuery({
    queryKey: acceptedRequestsKey(userId),
    queryFn: fetchAcceptedRequests,
    enabled: userId !== undefined,
  });
}

// Push-сповіщень поки немає, тож відкрита головна майстра сама перевіряє нові заявки.
export const INCOMING_REQUESTS_POLL_MS = 30_000;

/**
 * `poll`: поки екран відкритий, оновлювати список кожні 30 секунд. Коли застосунок у фоні,
 * TanStack Query пропускає ці оновлення.
 */
export function useIncomingRequests(
  userId: number | undefined,
  { poll = false }: { poll?: boolean } = {},
) {
  return useQuery({
    queryKey: incomingRequestsKey(userId),
    queryFn: fetchIncomingRequests,
    enabled: userId !== undefined,
    refetchInterval: poll ? INCOMING_REQUESTS_POLL_MS : false,
  });
}

function updateMockRequestDecision(
  issueId: number,
  decision: RequestDecision,
): void {
  const request = MOCK_MASTER_REQUESTS.find((item) => item.id === issueId);
  const issue = MOCK_ISSUES.find((item) => item.id === issueId);
  const issueDetail = MOCK_ISSUE_DETAILS[issueId];

  if (!request || !issue || !issueDetail) {
    throw new Error(`Mock issue ${issueId} not found`);
  }

  if (issue.status !== 'sent') {
    throw new Error(`Cannot respond to issue with status ${issue.status}`);
  }

  const newStatus = decision === 'accept' ? 'accepted' : 'declined';
  const now = new Date().toISOString();

  request.status = newStatus;
  issue.status = newStatus;
  issue.updated_at = now;

  issueDetail.status = newStatus;
  issueDetail.updated_at = now;

  if (decision === 'accept') {
    issue.assignee_master_id = 12;
    issueDetail.assignee_master_id = 12;
    issueDetail.assigned_master = {
      name: 'Андрій Мельник',
      rating: 4.9,
    };
  }

  issueDetail.timeline = [
    ...issueDetail.timeline,
    {
      id: Math.max(0, ...issueDetail.timeline.map((event) => event.id)) + 1,
      status: newStatus,
      created_at: now,
      actor_id: 12,
    },
  ];
}

export function respondToRequest(
  issueId: number,
  decision: RequestDecision,
): Promise<void> {
  return withMock(
    async () => {
      await apiRequest<unknown>(`/issues/${issueId}/${decision}`, {
        method: 'POST',
      });
    },
    () => updateMockRequestDecision(issueId, decision),
  );
}

export function respondMutationKey(userId: number | undefined) {
  return ['masters', 'me', 'requests', 'respond', userId] as const;
}

export function useRespondToRequest(userId: number | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: respondMutationKey(userId),
    mutationFn: ({
      issueId,
      decision,
    }: {
      issueId: number;
      decision: RequestDecision;
    }) => respondToRequest(issueId, decision),
    onMutate: async ({ issueId }) => {
      const key = incomingRequestsKey(userId);
      const generation = getAuthSessionGeneration();
      await queryClient.cancelQueries({ queryKey: key });
      const current = queryClient.getQueryData<MasterRequest[]>(key);
      const removed = current?.find((request) => request.id === issueId);
      if (current) {
        queryClient.setQueryData<MasterRequest[]>(
          key,
          current.filter((request) => request.id !== issueId),
        );
      }
      return { key, generation, removed };
    },
    onSuccess: (_data, { issueId }, context) => {
      if (!context || context.generation !== getAuthSessionGeneration()) {
        return;
      }
      queryClient.setQueryData<MasterRequest[]>(context.key, (current) =>
        current?.filter((request) => request.id !== issueId),
      );
    },
    onError: (_error, _variables, context) => {
      if (
        !context?.removed ||
        context.generation !== getAuthSessionGeneration()
      ) {
        return;
      }
      const removed = context.removed;
      queryClient.setQueryData<MasterRequest[]>(context.key, (current) =>
        current && !current.some((request) => request.id === removed.id)
          ? sortNewestFirst([...current, removed])
          : current,
      );
    },
    onSettled: (_data, _error, _variables, context) => {
      if (!context || context.generation !== getAuthSessionGeneration()) {
        return;
      }

      void queryClient.invalidateQueries({ queryKey: context.key });
      void queryClient.invalidateQueries({
        queryKey: acceptedRequestsKey(userId),
      });
      void queryClient.invalidateQueries({ queryKey: ['issues'] });
    },
  });
}

export function usePendingDecisionIds(userId: number | undefined): number[] {
  return useMutationState({
    filters: { mutationKey: respondMutationKey(userId), status: 'pending' },
    select: (mutation) =>
      (mutation.state.variables as { issueId: number } | undefined)?.issueId,
  }).filter((issueId): issueId is number => issueId !== undefined);
}

export function useFailedDecisionIds(userId: number | undefined): number[] {
  return useMutationState({
    filters: { mutationKey: respondMutationKey(userId), status: 'error' },
    select: (mutation) =>
      (mutation.state.variables as { issueId: number } | undefined)?.issueId,
  }).filter((issueId): issueId is number => issueId !== undefined);
}

export function visibleRequests(
  requests: MasterRequest[],
  pendingIds: number[],
): MasterRequest[] {
  return pendingIds.length === 0
    ? requests
    : requests.filter((request) => !pendingIds.includes(request.id));
}
