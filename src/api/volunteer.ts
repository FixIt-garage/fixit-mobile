import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, apiGet, apiRequest } from '../../api/client';
import { withMock } from './mock';

type VolunteerRequestResponse = {
  id: number;
  title: string;
  description: string;
  category_id: number | null;
  address: string | null;
  city: string | null;
  district: string | null;
  event_date: string | null;
  status: string;
  joined: number;
  needed: number | null;
  is_joined: boolean;
  organization: { id: number; name: string; is_verified: boolean };
};

type VolunteerRequestListResponse = {
  items: VolunteerRequestResponse[];
  total: number;
  limit: number;
  offset: number;
};

export type VolunteerRequest = {
  id: number;
  title: string;
  organizationName: string;
  eventDate: Date;
  place: string;
  joined: number;
  needed: number | null;
  isJoined: boolean;
};

export type VolunteerRequestList = {
  items: VolunteerRequest[];
  total: number;
};

export const NEARBY_VOLUNTEER_LIMIT = 3;

export function toVolunteerRequest(response: VolunteerRequestResponse): VolunteerRequest | null {
  if (!response.event_date) {
    return null;
  }
  return {
    id: response.id,
    title: response.title,
    organizationName: response.organization.name,
    eventDate: new Date(response.event_date),
    place: response.district ?? response.city ?? response.address ?? '',
    joined: response.joined,
    needed: response.needed,
    isJoined: response.is_joined,
  };
}

export function volunteerRequestsQuery(city: string | null, limit: number, offset: number): string {
  const params: [string, string][] = [
    ['limit', String(limit)],
    ['offset', String(offset)],
  ];
  if (city) {
    params.unshift(['city', city]);
  }
  return params.map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join('&');
}

export const MOCK_VOLUNTEER_REQUESTS: VolunteerRequest[] = [
  {
    id: 7,
    title: 'Полагодити обігрівачі в притулку',
    organizationName: 'БФ «Тепла хата»',
    eventDate: new Date(2026, 9, 26, 10, 0),
    place: 'Сихів',
    joined: 2,
    needed: 5,
    isJoined: false,
  },
];

export function fetchVolunteerRequests(
  city: string | null,
  limit: number,
  offset = 0,
): Promise<VolunteerRequestList> {
  return withMock(
    async () => {
      const response = await apiGet<VolunteerRequestListResponse>(
        `/volunteer-requests?${volunteerRequestsQuery(city, limit, offset)}`,
      );
      return {
        items: response.items
          .map(toVolunteerRequest)
          .filter((item): item is VolunteerRequest => item !== null),
        total: response.total,
      };
    },
    () => ({ items: MOCK_VOLUNTEER_REQUESTS, total: MOCK_VOLUNTEER_REQUESTS.length }),
  );
}

export function nearbyVolunteerRequestsKey(userId: number | undefined) {
  return ['volunteer-requests', 'nearby', userId] as const;
}

export function useNearbyVolunteerRequests(
  userId: number | undefined,
  city: string | null,
  enabled: boolean,
) {
  return useQuery({
    queryKey: [...nearbyVolunteerRequestsKey(userId), city],
    queryFn: () => fetchVolunteerRequests(city, NEARBY_VOLUNTEER_LIMIT),
    enabled: enabled && userId !== undefined && Boolean(city),
  });
}

export const VOLUNTEER_REQUESTS_PAGE_SIZE = 20;

export function useVolunteerRequests(city: string | null, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: ['volunteer-requests', 'list', city],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      fetchVolunteerRequests(city, VOLUNTEER_REQUESTS_PAGE_SIZE, pageParam),
    getNextPageParam: (lastPage, _pages, lastPageParam) => {
      // Заявки без дати відфільтровуються, тому довжину сторінки не рахуємо: йдемо за total з сервера.
      const next = lastPageParam + VOLUNTEER_REQUESTS_PAGE_SIZE;
      return next < lastPage.total ? next : undefined;
    },
    enabled,
  });
}

type VolunteerParticipantResponse = {
  id: number;
  first_name: string;
  avatar_url: string | null;
};

type VolunteerRequestDetailResponse = VolunteerRequestResponse & {
  participants: VolunteerParticipantResponse[];
};

export type VolunteerParticipant = {
  id: number;
  firstName: string;
  avatarUrl: string | null;
};

export type VolunteerRequestDetail = {
  id: number;
  title: string;
  description: string;
  organizationName: string;
  eventDate: Date | null;
  address: string | null;
  place: string;
  joined: number;
  needed: number | null;
  isJoined: boolean;
  isOpen: boolean;
  participants: VolunteerParticipant[];
};

export function formatVolunteerPlace(
  city: string | null,
  address: string | null,
  district: string | null,
): string {
  const main = [city, address].filter(Boolean).join(', ');
  if (!main) {
    return district ?? '';
  }
  return district ? `${main} (${district})` : main;
}

export function toVolunteerRequestDetail(
  response: VolunteerRequestDetailResponse,
): VolunteerRequestDetail {
  return {
    id: response.id,
    title: response.title,
    description: response.description,
    organizationName: response.organization.name,
    eventDate: response.event_date ? new Date(response.event_date) : null,
    address: response.address,
    place: formatVolunteerPlace(response.city, response.address, response.district),
    joined: response.joined,
    needed: response.needed,
    isJoined: response.is_joined,
    isOpen: response.status === 'open',
    participants: response.participants.map((participant) => ({
      id: participant.id,
      firstName: participant.first_name,
      avatarUrl: participant.avatar_url,
    })),
  };
}

export type VolunteerJoinState = 'joined' | 'full' | 'finished' | 'open';

export function volunteerJoinState(request: VolunteerRequestDetail, now = new Date()): VolunteerJoinState {
  if (request.isJoined) {
    return 'joined';
  }
  if (!request.isOpen || (request.eventDate !== null && request.eventDate < now)) {
    return 'finished';
  }
  if (request.needed !== null && request.joined >= request.needed) {
    return 'full';
  }
  return 'open';
}

export const MOCK_VOLUNTEER_REQUEST_DETAIL: VolunteerRequestDetail = {
  id: 7,
  title: 'Полагодити обігрівачі в притулку',
  description:
    'У притулку для тварин не працюють 4 масляні обігрівачі. Потрібно перевірити й полагодити до холодів. Запчастини купує фонд.',
  organizationName: 'БФ «Тепла хата»',
  eventDate: new Date(2026, 11, 13, 10, 0),
  address: 'вул. Хуторівка, 4',
  place: 'Львів, вул. Хуторівка, 4 (Сихів)',
  joined: 3,
  needed: 5,
  isJoined: false,
  isOpen: true,
  participants: [
    { id: 1, firstName: 'Іван', avatarUrl: null },
    { id: 2, firstName: 'Олег', avatarUrl: null },
    { id: 3, firstName: 'Тарас', avatarUrl: null },
  ],
};

export function volunteerRequestDetailKey(requestId: number) {
  return ['volunteer-requests', 'detail', requestId] as const;
}

export function fetchVolunteerRequestDetail(requestId: number): Promise<VolunteerRequestDetail> {
  return withMock(
    async () =>
      toVolunteerRequestDetail(
        await apiGet<VolunteerRequestDetailResponse>(`/volunteer-requests/${requestId}`),
      ),
    () => ({ ...MOCK_VOLUNTEER_REQUEST_DETAIL, id: requestId }),
  );
}

export function useVolunteerRequestDetail(requestId: number) {
  return useQuery({
    queryKey: volunteerRequestDetailKey(requestId),
    queryFn: () => fetchVolunteerRequestDetail(requestId),
  });
}

export function joinVolunteerRequest(requestId: number): Promise<VolunteerRequestDetail> {
  return withMock(
    async () =>
      toVolunteerRequestDetail(
        await apiRequest<VolunteerRequestDetailResponse>(`/volunteer-requests/${requestId}/join`, {
          method: 'POST',
        }),
      ),
    () => ({
      ...MOCK_VOLUNTEER_REQUEST_DETAIL,
      id: requestId,
      joined: MOCK_VOLUNTEER_REQUEST_DETAIL.joined + 1,
      isJoined: true,
    }),
  );
}

export function leaveVolunteerRequest(requestId: number): Promise<void> {
  return withMock(
    () => apiRequest<void>(`/volunteer-requests/${requestId}/join`, { method: 'DELETE' }),
    () => undefined,
  );
}

function errorDetail(error: unknown): string {
  if (error instanceof ApiError && error.body && typeof error.body === 'object') {
    const detail = (error.body as { detail?: unknown }).detail;
    return typeof detail === 'string' ? detail.toLowerCase() : '';
  }
  return '';
}

export function joinErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 409) {
    const detail = errorDetail(error);
    if (detail.includes('full')) {
      return 'Усі місця вже зайняті.';
    }
    if (detail.includes('closed') || detail.includes('happened')) {
      return 'Набір на цю подію вже завершено.';
    }
    if (detail.includes('already joined')) {
      return 'Ви вже долучились до цього запиту.';
    }
  }
  if (error instanceof ApiError && error.status === 404) {
    return 'Запит більше не доступний.';
  }
  return 'Не вдалося долучитися. Перевірте інтернет і спробуйте ще раз.';
}

export const LEAVE_ERROR = 'Не вдалося скасувати участь. Спробуйте ще раз.';

function invalidateVolunteerLists(queryClient: ReturnType<typeof useQueryClient>) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ['volunteer-requests', 'list'] }),
    queryClient.invalidateQueries({ queryKey: ['volunteer-requests', 'nearby'] }),
  ]);
}

export function useJoinVolunteerRequest(requestId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => joinVolunteerRequest(requestId),
    onSuccess: (detail) => {
      queryClient.setQueryData(volunteerRequestDetailKey(requestId), detail);
    },
    onError: (error) => {
      if (error instanceof ApiError && (error.status === 409 || error.status === 404)) {
        void queryClient.invalidateQueries({ queryKey: volunteerRequestDetailKey(requestId) });
      }
    },
    onSettled: () => invalidateVolunteerLists(queryClient),
  });
}

export function useLeaveVolunteerRequest(requestId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => leaveVolunteerRequest(requestId),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: volunteerRequestDetailKey(requestId) }),
        invalidateVolunteerLists(queryClient),
      ]),
  });
}
